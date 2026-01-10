import React, { createContext, useContext, useEffect, useState } from "react";
import { useHistory } from "react-router-dom";
import axios from "axios";

const ChatContext = createContext();

const ChatProvider = ({ children }) => {
  const [user, setUser] = useState();
  const [selectedChat, setSelectedChat] = useState();
  const [notification, setNotification] = useState([]);
  const [chats, setChats] = useState([]);
  const history = useHistory();

  // Function to refresh user data from backend
  const refreshUserData = async () => {
    const userInfo = JSON.parse(localStorage.getItem("userInfo"));
    if (!userInfo || !userInfo.token) return;

    try {
      const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:8081";
      const config = {
        headers: { Authorization: `Bearer ${userInfo.token}` },
      };
      const { data } = await axios.get(`${API_BASE_URL}/api/user/profile`, config);
      
      // Merge with existing token
      const updatedUser = { ...data, token: userInfo.token };
      localStorage.setItem("userInfo", JSON.stringify(updatedUser));
      setUser(updatedUser);
      
      console.log("User data refreshed from backend:", updatedUser);
      console.log("Photo field:", updatedUser.photo);
      console.log("Pic field:", updatedUser.pic);
    } catch (error) {
      console.error("Error refreshing user data:", error);
    }
  };

  useEffect(() => {
    const userInfo = JSON.parse(localStorage.getItem("userInfo"));
    if (userInfo) {
      // Debug: Log user data to check photo field
      console.log("User data from localStorage:", userInfo);
      console.log("Photo field:", userInfo.photo);
      console.log("Pic field:", userInfo.pic);
      
      setUser(userInfo);
      
      // Refresh user data from backend to get latest photo
      refreshUserData();
    } else {
      history.push("/");
    }
  }, [history]);

  return (
    <ChatContext.Provider
      value={{
        user,
        setUser,
        selectedChat,
        setSelectedChat,
        notification,
        setNotification,
        chats,
        setChats,
        refreshUserData,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};

const ChatState = () => {
  return useContext(ChatContext);
};
export { ChatState };
export default ChatProvider;
