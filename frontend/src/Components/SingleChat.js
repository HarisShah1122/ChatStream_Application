import { FormControl } from "@chakra-ui/form-control";
import { Box, Text } from "@chakra-ui/layout";
import {
  Button,
  IconButton,
  Spinner,
  Textarea,
  useToast,
} from "@chakra-ui/react";
import { getSender, getSenderFull } from "../config/ChatLogics";
import { useEffect, useState } from "react";
import axios from "axios";
import { ArrowBackIcon } from "@chakra-ui/icons";
import ProfileModal from "./ProfileModal";
import UpdateGroupChatModal from "./UpdateGroupChatModal";
import { ChatState } from "../context/chatProvider";
import ScrollableChat from "./ScrollableChat";
import SpeechToText from "./SpeectToText";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPaperPlane } from "@fortawesome/free-solid-svg-icons";
import io from "socket.io-client";

const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:8081";
const ENDPOINT = process.env.REACT_APP_SOCKET_URL || "http://localhost:8081";

let socket, selectedChatCompare;

const SingleChat = ({ fetchAgain, setFetchAgain }) => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [newMessage, setNewMessage] = useState("");
  const [socketConnected, setSocketConnected] = useState(false);
  const [typing, setTyping] = useState(false);
  const [istyping, setIsTyping] = useState(false);
  const toast = useToast();
  const { user, selectedChat, setSelectedChat, notification, setNotification } =
    ChatState();

  const handleSpeechResult = (result) => setNewMessage(result);

  const countNewlines = (text) => (text.match(/\n/g) || []).length;

  const fetchMessages = async () => {
    if (!selectedChat) return;
    try {
      setLoading(true);
      const config = {
        headers: { Authorization: `Bearer ${user.token}` },
      };
      const { data } = await axios.get(
        `${API_BASE_URL}/api/message/${selectedChat._id}`,
        config
      );
      setMessages(data);
      setLoading(false);
      socket.emit("join chat", selectedChat._id);
    } catch (error) {
      toast({
        title: "Error Occurred",
        description: "Failed to Load the Messages",
        status: "error",
        duration: 2000,
        isClosable: true,
        position: "bottom",
      });
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim()) return;
    socket.emit("stop typing", selectedChat._id);

    try {
      const config = {
        headers: {
          "Content-type": "application/json",
          Authorization: `Bearer ${user.token}`,
        },
      };

      const messageContent = newMessage.replace(/\n/g, "<br>");

      // Send user message
      const { data: userMsg } = await axios.post(
        `${API_BASE_URL}/api/message`,
        { content: messageContent, chatId: selectedChat._id },
        config
      );

      socket.emit("new message", userMsg);
      setMessages([...messages, userMsg]);
      setNewMessage("");
      setFetchAgain(!fetchAgain);

      // Send to AI and receive response
      const { data: aiRes } = await axios.post(
        `${API_BASE_URL}/api/ai/reply`,
        { message: messageContent },
        config
      );

      const aiReply = {
        _id: `ai-${Date.now()}`, // temporary ID for frontend
        content: aiRes.reply,
        sender: {
          _id: "ai_bot",
          name: "AI Assistant",
          email: "ai@chat.app",
          pic: "", // optionally include avatar
        },
        chat: { _id: selectedChat._id },
      };

      setMessages((prev) => [...prev, aiReply]);
      setFetchAgain(!fetchAgain);
    } catch (error) {
      toast({
        title: "Error Occurred",
        description: "Failed to send the Message or get AI reply",
        status: "error",
        duration: 2000,
        isClosable: true,
        position: "bottom",
      });
    }
  };

  const typingHandler = (e) => {
    setNewMessage(e.target.value);
    if (!socketConnected || !selectedChat?._id) return;

    if (!typing) {
      setTyping(true);
      socket.emit("typing", selectedChat._id);
    }

    const lastTypingTime = new Date().getTime();
    setTimeout(() => {
      const timeNow = new Date().getTime();
      if (timeNow - lastTypingTime >= 1000 && typing) {
        socket.emit("stop typing", selectedChat._id);
        setTyping(false);
      }
    }, 1000);
  };

  useEffect(() => {
    socket = io(ENDPOINT);
    socket.emit("setup", user);
    socket.on("connected", () => setSocketConnected(true));
    socket.on("typing", () => setIsTyping(true));
    socket.on("stop typing", () => setIsTyping(false));

    return () => {
      socket.off("connected");
      socket.off("typing");
      socket.off("stop typing");
    };
  }, [user]);

  useEffect(() => {
    if (!selectedChat) return;
    setNewMessage("");
    fetchMessages();
    selectedChatCompare = selectedChat;
  }, [selectedChat]);

  useEffect(() => {
    socket.on("message recieved", (newMessageRecieved) => {
      if (
        !selectedChatCompare ||
        selectedChatCompare._id !== newMessageRecieved.chat._id
      ) {
        if (!notification.find((n) => n._id === newMessageRecieved._id)) {
          setNotification([newMessageRecieved, ...notification]);
          setFetchAgain(!fetchAgain);
        }
      } else {
        setMessages((prev) => [...prev, newMessageRecieved]);
        setFetchAgain(!fetchAgain);
      }
    });
  }, [notification, fetchAgain]);

  return (
    <>
      {selectedChat ? (
        <>
          <Text
            fontSize={{ base: "28px", md: "30px" }}
            pb={3}
            px={2}
            w="100%"
            display="flex"
            justifyContent={{ base: "space-between" }}
            alignItems="center"
          >
            <IconButton
              display={{ base: "flex", md: "none" }}
              icon={<ArrowBackIcon boxSize={6} />}
              bg="transparent"
              color="blue.700"
              onClick={() => setSelectedChat("")}
            />
            {!selectedChat.isGroupChat ? (
              <>
                {getSender(user, selectedChat.users)}
                <ProfileModal user={getSenderFull(user, selectedChat.users)} />
              </>
            ) : (
              <>
                {selectedChat.chatName.toUpperCase()}
                <UpdateGroupChatModal
                  fetchAgain={fetchAgain}
                  setFetchAgain={setFetchAgain}
                  fetchMessages={fetchMessages}
                />
              </>
            )}
          </Text>

          <Box
            display="flex"
            flexDir="column"
            justifyContent="flex-end"
            p={3}
            bg="#ece5dd"
            w="100%"
            flex="1"
            borderRadius="lg"
            overflowY="auto"
            sx={{
              "&::-webkit-scrollbar": { display: "none" },
              scrollbarWidth: "none",
            }}
          >
            {loading ? (
              <Spinner
                size="xl"
                w={20}
                h={20}
                alignSelf="center"
                margin="auto"
              />
            ) : (
              <ScrollableChat messages={messages} />
            )}

            {istyping && (
              <Text fontSize="sm" color="gray.500">
                typing...
              </Text>
            )}
          </Box>

          <FormControl display="flex" mt={3}>
            <Textarea
              bg="white"
              placeholder="Type a message..."
              value={newMessage}
              onChange={typingHandler}
              borderRadius="20px"
              minHeight="48px"
              rows={
                countNewlines(newMessage) === 0
                  ? 1
                  : Math.min(countNewlines(newMessage), 3)
              }
              resize="none"
            />
            <SpeechToText onSpeechResult={handleSpeechResult} />
            <Button
              bg="#075e54"
              onClick={sendMessage}
              borderRadius="50%"
              p={0}
              ml={1}
            >
              <FontAwesomeIcon icon={faPaperPlane} style={{ color: "white" }} />
            </Button>
          </FormControl>
        </>
      ) : (
        <Box
          display="flex"
          alignItems="center"
          justifyContent="center"
          h="100%"
        >
                    <Text fontSize="3xl" pb={3}>
            Click on a user to start chatting
          </Text>
        </Box>
      )}
    </>
  );
};

export default SingleChat;
