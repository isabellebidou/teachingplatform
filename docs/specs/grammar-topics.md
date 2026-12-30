# Grammar topics

Public grammar practice: pick a topic, read its rule, fill the gaps, get a score. Admins edit topics in place.

## Behaviour
- Page `/topics` (public). Lists topics, shows name, level, rule and examples, then runs a stored drill.
- Non-admins get active topics only; admins get all (inactive ones are styled differently).
- A drill is one entry of `topic.data[]`: `instructions` plus `questions[]` of `{ sentence, options: [{ text, isCorrect }] }`. "new drill" moves to the next entry.
- Scoring is client-side only (percentage, result table, praise above 80). Nothing is saved.
- Name and rule are bilingual `{ en, fr }`; instructions, examples and questions are single strings.
- Edit mode (admin) edits every field and the drills, then saves the whole topic.
- `/exercice` is a second, older player. No navigation links to it.

## Code
- `routes/grammarTopicsRoutes.js`, `models/GrammarTopic.js`
- `client/src/components/topics/`: `TopicsDashboard` (page and scoring), `TopicList`, `TopicDetails` (display and edit form), `DataEditor` (drills)
- `client/src/components/exercice/`: `QuestionBundle`, `Question`, `Answers`, `Answer` (shows options in lower case)
- `client/src/components/UserExercise.js`, `SelectTopic.js`: the `/exercice` page
- `client/src/actions/index.js` (`fetchTopics`, `fetchGrammarTopics`), `reducers/topicsReducer.js`, `reducers/grammarTopicReducer.js`
- UI strings: `client/src/locales/*/topic.json`, `exercise.json`; see [localization](localization.md)

## API
| Method | Path | Access |
|---|---|---|
| GET | `/api/grammarTopics_all` | public, includes correct answers |
| GET | `/api/grammarTopics` | signed in; filtered by `user.level`; unused by the client |
| PUT | `/api/grammarTopics/:id` | admin, CSRF token; see [auth](auth.md) |

There is no create or delete route.

## Data
- `level`: `A1`, `A2`, `B`, `C`. User levels and themes use `A1`..`C2`, so `B1` users match no `B` topic.
- Generator hints: `allowedAnswers`, `allowedIncorrectAnswers`, `suggestions`, `numberOfOptions`, `examples`, `commonErrors`, `detail`; see [exercise-generation](exercise-generation.md).
- `data[].questions` is `[Object]`: option shape and "one correct answer" are not validated.

## Seeds
- `seeds/grammar.seed.js` deletes all topics, then inserts A1 only, from `seeds/data/grammar.data.js` (names) and `grammar.rule.js` (rules, using the verb lists in `seeds/data/`).
- It sets no `data`, so seeded topics have no drills until an admin adds them. Run rules: [operations](operations.md).

## Tests
- `test/security/s2-topic-update.test.js`: only admins can PUT. No tests for reads, scoring or the client.

## Known gaps
- "Generate Exercise" on a topic with no drills throws in the client and the button stays loading.
- `dataSetIndex` is not reset when the topic changes or the drill stops; a topic with fewer drills then fails to start.
- Search does nothing: `!filteredTopics === ""` is always false.
- "+ Add Question" and "+ Add Option" do nothing: the click event is passed as the index.
- List textareas (answers, examples, etc.) drop empty lines on each keystroke, so Enter cannot start a new item.
- After save, the selection jumps back to the first topic.
- `/exercice` reads `data.questions` although `data` is an array, so it cannot start a drill.
- A question with no correct option crashes scoring on a wrong answer.
