import { combineReducers } from "redux";
//import { reducer as reduxForm } from "redux-form";
import authReducer from "./authReducer";
import userDataReducer from "./userDataReducer";
import usersReducer from "./usersReducer";
import cookieReducer from "./cookieReducer";
import audioReducer from './audioReducer';
import scriptReducer from "./scriptReducer";
import grammarTopicReducer from "./grammarTopicReducer";
import topicsReducer from "./topicsReducer";
export default combineReducers({
    auth : authReducer,
   // form : reduxForm,
    userdata: userDataReducer,
    users: usersReducer,
    cookie: cookieReducer,
    audios: audioReducer,
    scripts: scriptReducer,
    grammarTopics: grammarTopicReducer,
    topics: topicsReducer

});