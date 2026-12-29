import mongoose from "mongoose"
import requireLogin from "../middlewares/requireLogin.js"
import { transcribeAudio } from "../services/elevenLabsTranscription.js"
import fs from "fs"
import { convertWebmToWav } from "../services/convertWebmToWav.js"
import { analyzeAudioStress } from "../stress_engine/index.js"
import { safeAnalyzeAudioStress } from "../stress_engine/safe.js"
import { buildStressRequest } from "../services/buildStressRequest.js"
import upload from "../config/audioUpload.js"
import {
  requireRecordingAccess,
  reserveRecording,
  releaseRecording,
} from "../middlewares/usageLimits.js"
import i18n from "../i18n.js"
import { randomUUID } from "node:crypto"
import {
  uploadFile,
  deleteFile,
  deleteSeveralAudios,
  getObjectSignedUrl,
} from "../services/s3.js"
import { logError as error, log } from "../services/utils.js"
import {
  normalize,
  compareWords,
  generateFeedback,
  generateStressFeedback,
} from "./helpers.js"
import keys from "../config/keys.js"

const Audio = mongoose.model("audios")
const Script = mongoose.model("Script")
const User = mongoose.model("users")
const stress = true
const vowelQuality = false //set to true to enable vowel quality feedback

export default (app) => {
  app.post(
    "/api/audio",
    requireLogin,
    requireRecordingAccess,
    upload.single("audio"),
    async (req, res) => {
      let reservationAcquired = false
      let transcriptionPaid = false
      let recordingCommitted = false
      let s3Key
      let status = 200
      let responseBody
      let failureMessage = "Audio upload failed"

      try {
        if (!req.file) {
          status = 400
          responseBody = "No audio file provided"
        } else if (req.user.type !== "admin" && req.file.size > 250000) {
          status = 403
          responseBody = { message: "out of capacity" }
        } else {
          const { buffer, mimetype, originalname } = req.file
          const { scriptId, lang } = req.body
          const shouldGenerateStressFeedback =
            req.body.stress === undefined
              ? stress
              : req.body.stress === true || req.body.stress === "true"
          const shouldGenerateVowelFeedback =
            req.body.vowel === undefined
              ? vowelQuality
              : req.body.vowel === true || req.body.vowel === "true"

          let script
          try {
            script = await Script.findById(scriptId)
          } catch (err) {
            failureMessage = "Script lookup failed"
            throw err
          }

          if (!script) {
            status = 404
            responseBody = "Script not found"
          } else {
            const limit = await reserveRecording(req.user)
            if (limit) {
              status = 429
              responseBody = { message: "recording limit reached", limit }
            } else {
              reservationAcquired = req.user.type !== "admin"

              let transcriptionResult
              try {
                transcriptionResult = await transcribeAudio(
                  buffer,
                  mimetype,
                  originalname,
                )
              } catch (err) {
                failureMessage = "Transcription failed"
                throw err
              }
              transcriptionPaid = true

              const transcriptText = transcriptionResult.text
              const feedback = generateFeedback(
                lang,
                compareWords(
                  normalize(script.sentence).split(" "),
                  normalize(transcriptText).split(" "),
                ),
                transcriptText,
              )

              let wavBuffer
              try {
                wavBuffer = await convertWebmToWav(buffer)
              } catch (err) {
                failureMessage = "Audio conversion failed"
                throw err
              }

              s3Key = `audios/${req.user.id}/${randomUUID()}`
              try {
                await uploadFile(buffer, s3Key, mimetype)
              } catch (err) {
                failureMessage = "Upload failed"
                throw err
              }

              const audioDoc = await new Audio({
                _user: req.user.id,
                _script: scriptId,
                s3Key,
                mimeType: mimetype,
                transcript: transcriptText,
                feedback,
              }).save()
              recordingCommitted = true
              responseBody = audioDoc

              if (shouldGenerateStressFeedback) {
                try {
                  const stressFeedbackResult = await buildStressFeedback({
                    wavBuffer,
                    script,
                    transcriptionResult,
                    lang,
                  })
                  audioDoc.stressFeedback = stressFeedbackResult
                  await audioDoc.save()
                } catch (err) {
                  console.error("❌ [audio] stress engine failed:", err)
                }
              }

              if (shouldGenerateVowelFeedback) {
                try {
                  const vowelQualityFeedback = await analyzeVowelQuality({
                    wavBuffer,
                    transcriptionResult,
                    script,
                  })
                  audioDoc.vowelQualityFeedback = vowelQualityFeedback
                  await audioDoc.save()
                } catch (err) {
                  console.error("❌ [audio] vowel quality failed:", err)
                }
              }

              try {
                await User.findByIdAndUpdate(req.user.id, {
                  $inc: { numberOfRecordings: 1 },
                })
              } catch (err) {
                console.error("Recording counter update failed:", err.name)
              }

              responseBody = audioDoc
            }
          }
        }
      } catch (err) {
        console.error("🔥 [audio] UNHANDLED ERROR:", err)
        status = recordingCommitted ? 200 : 500
        if (!recordingCommitted) responseBody = failureMessage
      } finally {
        if (s3Key && !recordingCommitted) {
          try {
            await deleteFile(s3Key)
          } catch (err) {
            console.error("Audio S3 cleanup failed:", err.name, s3Key)
          }
        }

        if (reservationAcquired && !transcriptionPaid) {
          try {
            await releaseRecording(req.user)
          } catch (err) {
            console.error("Recording reservation release failed:", err.name)
          }
        }
      }

      res.status(status).send(responseBody)
    },
  )

  async function buildStressFeedback({
    wavBuffer,
    script,
    transcriptionResult,
    lang,
  }) {
    // ================= STRESS ENGINE =================
    let stressResult
    try {
      const payload = buildStressRequest({
        scriptText: script.sentence,
        audioBuffer: wavBuffer,
        elevenLabs: transcriptionResult.raw,
        partsOfSpeech: script.partsOfSpeech,
      })

      stressResult = await analyzeAudioStress(payload)
    } catch (err) {
      console.error("❌ [audio] stress engine failed:", err)
      return []
    }

   // console.log("🧠 [audio] stress analysis OK")

    return generateStressFeedback(stressResult, lang)
  }
  /*async function buildVowelQualityFeedback({
    wavBuffer,
    script,
    transcriptionResult,
    lang,
  }) {
    // =============================== tbd
    let vowelQualityResult
    try {
      const payload = buildVowelQualityRequest({
        // =============================== tbd
      })

      vowelQualityResult = await analyzeVowelQuality(payload)
    } catch (err) {
      console.error("❌ [audio] vowelQuality failed:", err)
      return []
    }
  }*/
  function buildVowelTargets(script, transcriptionResult) {
    return script.targetVowels
      .map((target, index) => {
        const transcriptionWord = transcriptionResult.words.find(
          ({ word }) => word.toLowerCase() === target.word.toLowerCase(),
        )

        if (!transcriptionWord) {
          return null
        }

        return {
          id: `${target.word}-${index + 1}`,
          word: target.word,
          vowel: target.vowel,
          targetVowel: target.targetVowel,
          wordStartMs: transcriptionWord.startMs,
          wordEndMs: transcriptionWord.endMs,
        }
      })
      .filter(Boolean)
  }
  async function analyzeVowelQuality({
    wavBuffer,
    transcriptionResult,
    script,
  }) {
    const targets = buildVowelTargets(script, transcriptionResult)

    if (targets.length === 0) {
      return { results: [] }
    }

    const form = new FormData()

    form.append(
      "audio",
      new Blob([wavBuffer], { type: "audio/wav" }),
      "recording.wav",
    )

    form.append("targets", JSON.stringify(targets))
   
    console.log("🧠 [audio] sending request to :", `${keys.VOWEL_QUALITY_URL}/analyze`)

    const response = await fetch(`${keys.VOWEL_QUALITY_URL}/analyze`, {
      method: "POST",
      body: form,
    })

    if (!response.ok) {
      throw new Error(`Vowel quality service failed: ${response.status}`)
    }

    return response.json()
  }
  app.delete("/api/user_audios/delete", requireLogin, async (req, res) => {
    const { idsToDelete } = req.body
    const isId = (id) => typeof id === "string" && /^[a-f\d]{24}$/i.test(id)

    if (!Array.isArray(idsToDelete) || !idsToDelete.length || !idsToDelete.every(isId)) {
      return res.status(400).send({ error: "invalid id list" })
    }

    try {
      const owned = await Audio.find(
        { _id: { $in: idsToDelete }, _user: req.user.id },
        { s3Key: 1 },
      )

      await deleteSeveralAudios(owned)
      const result = await Audio.deleteMany({
        _id: { $in: owned.map((audio) => audio._id) },
      })

      res.send(result)
    } catch (err) {
      error(err)
      res.status(500).send("Failed to delete audios")
    }
  })

  app.get("/api/user_audios", requireLogin, async (req, res) => {
    try {
      log("GET /api/user_audios")

      const audios = await Audio.find({ _user: req.user.id }).populate(
        "_script",
        //  path: "_script",
        //  select: "sentence",
      )

      res.send(audios)
    } catch (err) {
      error(err)
      res.status(500).send("Failed to fetch audios")
    }
  })

  app.get("/api/audio-url/:id", requireLogin, async (req, res) => {
    try {
      const audio = await Audio.findById(req.params.id)

      if (!audio) {
        return res.status(404).json({ error: "Audio not found" })
      }

      if (audio._user.toString() !== req.user.id) {
        return res.status(403).json({ error: "Unauthorized" })
      }

      const url = await getObjectSignedUrl(audio.s3Key)
      res.json({ url })
    } catch (err) {
      error(err)
      res.status(500).json({ error: "Failed to generate URL" })
    }
  })
}
