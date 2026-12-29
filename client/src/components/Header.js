import { useEffect, useState } from "react"
import { useSelector } from "react-redux"
import { Link, useLocation } from "react-router-dom"
import MenuButton from "./MenuButton"
//https://react-icons.github.io/react-icons/search/
import { fetchCookieValue } from "../actions"
import { MdLanguage } from "react-icons/md";
import { AiOutlineLogout, AiOutlineAudio, AiOutlineHome } from "react-icons/ai"
import { BsPencil } from "react-icons/bs"
import { MdHeadphones } from "react-icons/md"
import { IoDocumentsOutline } from "react-icons/io5"
//import { MdOutlineSchool } from "react-icons/md"
import { FaUsers } from "react-icons/fa"
import { FaBookOpen } from "react-icons/fa6"
import axios from "axios"

import Logo from "./Logo"
import Settings from "./Settings"
import Approval from "./Approval"

function Header() {
  const location = useLocation()
  const [showSettings, setShowSettings] = useState(false)
  const [showApproval, setShowApproval] = useState(false)
  const auth = useSelector((state) => state.auth)
  //const cookie = useSelector((state) => state.cookie)

  useEffect(() => {
    fetchCookieValue()
  }, )
  const isAdmin = auth && auth.type === "admin"
  const isGuest = auth && auth.type === "guest"

  const handleLogout = async () => {
    try {
      await axios.post("/api/logout")
      window.location.assign("/")
    } catch (err) {
      console.error("Logout failed:", err)
    }
  }

  const navItems = [
    {
      path: "/",
      icon: AiOutlineHome,
      visible: true,
      disabled: false,
    },
    {
      path: "/topics",
      icon: FaBookOpen,
      visible: true,
      disabled: false,
    },
    {
      path: "/users",
      icon: FaUsers,
      visible: isAdmin,
      disabled: false,
    },
    {
      path: "/documents",
      icon: IoDocumentsOutline,
      visible: auth && isAdmin,
      disabled: false,
    },
    {
      path: "/board",
      icon: BsPencil,
      visible: auth && !isGuest,
      disabled: false,
    },

    {
      path: "/stress",
      icon: MdHeadphones,
      visible: true,
      disabled: false,
    },
    {
      path: "/dashboard",
      icon: AiOutlineAudio,
      visible: true,
      disabled: !auth || isGuest ? true : false,
    },
  ]

  const browserLocale = navigator.language || navigator.userLanguage
  const code = browserLocale.split("-")[0]
  const language =
    auth?.language || code || navigator.language || navigator.userLanguage

  useEffect(() => {
    if (isGuest) {
      setShowApproval(true)
    }
  }, [isGuest])

  const renderContent = () => (
    <>
      <h2 className="headertitle"> Izzy Speak English</h2>

      <nav className="navigation">
        {/* 🌐 Language button */}
        {auth && (
          <button
            id="languagebtn"
            className="button"
            onClick={() => setShowSettings(true)}
          >
            <MdLanguage style={{ color: "#7f5f87" }}/> {language.toLowerCase()}
          </button>
        )}
        {navItems
          .filter((item) => item.visible)
          .map((item) => {
            const Icon = item.icon
            const isActive = location.pathname === item.path

            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={(e) => {
                  if (item.disabled) e.preventDefault()
                }}
                className={`button ${isActive ? "onPath" : ""}${item.disabled ? "onPathDisabled" : ""}`}
              >
                <Icon />
              </Link>
            )
          })}
          {auth && (
          <button className="button" type="button" onClick={handleLogout} aria-label="Log out">
            <AiOutlineLogout style={{ color: "#7f5f87" }} />
          </button>
        )}
        {!auth && (
          <a href="/auth/google">
            
            <img
              src="/btn_google_signin_dark_normal_web.png"
              loading="lazy"
              alt="sign in with google"
            />
          </a>
        )}
      </nav>
    </>
  )

  return (
    <header className="header">
      <Logo />


      {<span>{renderContent()}</span>}

      <span>
        <MenuButton />
      </span>

      <Settings
        visible={showSettings}
        onClose={() => setShowSettings(false)}
        auth={auth}
      />
      {/* ✅ pending approval popup */}

      {showApproval && <Approval onClose={() => setShowApproval(false)} />}

      {/* ✅ Settings popup */}
      {showSettings && <Settings onClose={() => setShowSettings(false)} />}
    </header>
  )
}

export default Header
