import { useSelector } from "react-redux"

//import Payments from "./Payments";
import { Link } from "react-router-dom"
import { AiOutlineLogout } from "react-icons/ai"
//import { AiOutlineUser } from "react-icons/ai";
import { BsPencil } from "react-icons/bs" // <BsPencil />
import { MdHeadphones } from "react-icons/md"
import { AiOutlineAudio } from "react-icons/ai" //<AiOutlineAudio />
import { IoDocumentsOutline } from "react-icons/io5" //<IoDocumentsOutline />
import { FaUsers } from "react-icons/fa"
import { AiOutlineHome } from "react-icons/ai"
import { FaBookOpen } from "react-icons/fa6"
import { useLocation } from "react-router-dom"
import $ from "jquery"
import axios from "axios"

function MobileMenu() {
  const auth = useSelector((state) => state.auth)
  const navClick = () => {
    $("#mobilemenu").slideToggle()
  }
  const location = useLocation()
  const handleLogout = async () => {
    try {
      await axios.post("/api/logout")
      window.location.assign("/")
    } catch (err) {
      console.error("Logout failed:", err)
    }
  }
const renderMobileMenu = () => {
  const isAdmin = auth && auth.type === "admin"
  const isGuest = auth && auth.type === "guest"

  const navItems = [
    {
      path: "/",
      icon: AiOutlineHome,
      visible: true,
    },
    {
      path: "/topics",
      icon: FaBookOpen,
      visible: true,
    },
    {
      path: "/users",
      icon: FaUsers,
      visible: isAdmin,
    },
    {
      path: "/documents",
      icon: IoDocumentsOutline,
      visible: auth && isAdmin,
    },
    {
      path: "/dashboard",
      icon: AiOutlineAudio,
      visible: auth,
    },
    {
      path: "/board",
      icon: BsPencil,
      visible: auth && !isGuest,
    },
    {
      path: "/stress",
      icon: MdHeadphones,
      visible: true,
    },
  ]

  return (
    <ul id="mobilemenuul">
      {!auth && (
        <li className="mobilemenuli button">
          <a href="/auth/google">
            <img
              src="/btn_google_signin_dark_normal_web.png"
              alt="Sign in with Google"
            />
          </a>
        </li>
      )}

      {navItems
        .filter((item) => item.visible)
        .map((item) => {
          const Icon = item.icon
          const isActive = location.pathname === item.path

          return (
            <li key={item.path} className="mobilemenuli button">
              <Link
                to={item.path}
                className={`menubutton ${
                  isActive ? "onPathBtnMenuMobile" : "btnMenuMobile"
                }`}
              >
                <Icon className="mobileMenuIcon" />
              </Link>
            </li>
          )
        })}

      {auth && (
        <li className="mobilemenuli button">
          <button
            className="menubutton btnMenuMobile"
            type="button"
            onClick={handleLogout}
            aria-label="Log out"
          >
            <AiOutlineLogout
              className="mobileMenuIcon"
              style={{ color: "#7f5f87" }}
            />
          </button>
        </li>
      )}
    </ul>
  )
}

  return (
    <div>
      <nav data-role="navbar" id="mobilemenu" onClick={navClick}>
        {renderMobileMenu()}
      </nav>
    </div>
  )
}

export default MobileMenu
