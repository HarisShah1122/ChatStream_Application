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

  const handleSpeechResult = (result) => {
    if (result && result.trim()) {
      setNewMessage(result.trim());
      // Optionally auto-send after voice input (uncomment if desired)
      // setTimeout(() => sendMessage(), 500);
    }
  };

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
      if (socket && socketConnected) {
        socket.emit("join chat", selectedChat._id);
      }
    } catch (error) {
      console.error("Error fetching messages:", error);
      toast({
        title: "Error Occurred",
        description: error.response?.data?.message || "Failed to Load the Messages",
        status: "error",
        duration: 3000,
        isClosable: true,
        position: "bottom",
      });
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    const messageToSend = newMessage.trim();
    if (!messageToSend) {
      toast({
        title: "Empty message",
        description: "Please type a message",
        status: "warning",
        duration: 2000,
        isClosable: true,
        position: "bottom",
      });
      return;
    }
    
    if (!selectedChat || !selectedChat._id) {
      toast({
        title: "Error",
        description: "Please select a chat first",
        status: "warning",
        duration: 2000,
        isClosable: true,
        position: "bottom",
      });
      return;
    }

    if (!user || !user.token) {
      toast({
        title: "Authentication Error",
        description: "Please login again",
        status: "error",
        duration: 2000,
        isClosable: true,
        position: "bottom",
      });
      return;
    }

    if (socket && socketConnected) {
      socket.emit("stop typing", selectedChat._id);
    }

    try {
      const config = {
        headers: {
          "Content-type": "application/json",
          Authorization: `Bearer ${user.token}`,
        },
      };

      const messageContent = newMessage.trim().replace(/\n/g, "<br>");
      
      // Use chatId (handle both _id and id formats)
      const chatId = selectedChat._id || selectedChat.id;
      
      if (!chatId) {
        throw new Error("Invalid chat ID");
      }

      console.log("Sending message:", { content: messageContent, chatId, userId: user._id });

      // Send user message
      const { data: userMsg } = await axios.post(
        `${API_BASE_URL}/api/message`,
        { content: messageContent, chatId: chatId },
        config
      );
      
      console.log("Message sent successfully:", userMsg);

      // Transform response if needed (ensure _id format)
      const transformedMessage = {
        ...userMsg,
        _id: userMsg._id || userMsg.id,
        sender: userMsg.sender || userMsg.senderRef || {
          _id: user._id,
          name: user.name,
          email: user.email,
          pic: user.pic || user.photo,
        },
        chat: userMsg.chat || userMsg.chatRef || {
          _id: selectedChat._id,
          users: selectedChat.users || [],
        },
      };

      // Ensure chat.users is included for socket broadcasting
      if (!transformedMessage.chat.users && selectedChat.users) {
        transformedMessage.chat.users = selectedChat.users;
      }

      // Emit to socket if connected
      if (socket) {
        if (socketConnected) {
          console.log("Emitting message to socket:", transformedMessage);
          socket.emit("new message", transformedMessage);
        } else {
          console.warn("Socket not connected, attempting to reconnect...");
          socket.connect();
        }
      }
      
      setMessages([...messages, transformedMessage]);
      setNewMessage("");
      setFetchAgain(!fetchAgain);

      // Check if AI auto-response is enabled
      const aiSettings = JSON.parse(localStorage.getItem("aiSettings") || "{}");
      if (aiSettings.enabled && aiSettings.autoResponse && !selectedChat.isGroupChat) {
        // Delay AI response based on settings
        setTimeout(async () => {
          try {
            const aiConfig = {
              headers: {
                "Content-type": "application/json",
                Authorization: `Bearer ${user.token}`,
              },
            };

            const { data: aiRes } = await axios.post(
              `${API_BASE_URL}/api/ai/reply`,
              { message: messageContent },
              aiConfig
            );

            const aiReply = {
              _id: `ai-${Date.now()}`,
              content: aiRes.reply,
              sender: {
                _id: "ai_bot",
                name: "AI Assistant",
                email: "ai@chat.app",
                pic: "",
              },
              chat: {
                _id: selectedChat._id,
                users: selectedChat.users || [],
              },
              createdAt: new Date().toISOString(),
            };

            setMessages((prev) => [...prev, aiReply]);
            setFetchAgain(!fetchAgain);

            // Broadcast AI message via socket
            if (socket && socketConnected) {
              socket.emit("new message", aiReply);
            }
          } catch (error) {
            console.error("AI response error:", error);
            // Don't show error toast for AI failures, just log
          }
        }, aiSettings.responseDelay || 1000);
      }
    } catch (error) {
      console.error("Error sending message:", error);
      console.error("Error details:", {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        chatId: selectedChat._id,
        hasToken: !!user?.token,
      });
      
      let errorMessage = "Failed to send the message";
      
      if (error.response) {
        // Server responded with error
        errorMessage = error.response.data?.message || error.response.data || `Server error: ${error.response.status}`;
      } else if (error.request) {
        // Request made but no response
        errorMessage = "No response from server. Please check your connection.";
      } else {
        // Error in request setup
        errorMessage = error.message || "Failed to send the message";
      }
      
      toast({
        title: "Error Occurred",
        description: errorMessage,
        status: "error",
        duration: 4000,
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

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  useEffect(() => {
    if (!user) return;

    socket = io(ENDPOINT, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
    });
    
    socket.emit("setup", user);
    
    socket.on("connect", () => {
      console.log("Socket connected:", socket.id);
      setSocketConnected(true);
    });
    
    socket.on("connected", () => {
      console.log("Socket confirmed connected");
      setSocketConnected(true);
    });
    
    socket.on("disconnect", () => {
      console.log("Socket disconnected");
      setSocketConnected(false);
    });
    
    socket.on("typing", () => setIsTyping(true));
    socket.on("stop typing", () => setIsTyping(false));

    return () => {
      if (socket) {
        socket.off("connect");
        socket.off("connected");
        socket.off("disconnect");
        socket.off("typing");
        socket.off("stop typing");
        socket.disconnect();
      }
    };
  }, [user]);

  useEffect(() => {
    if (!selectedChat) return;
    setNewMessage("");
    fetchMessages();
    selectedChatCompare = selectedChat;
  }, [selectedChat]);

  useEffect(() => {
    if (!socket) return;

    const handleMessageReceived = (newMessageReceived) => {
      if (
        !selectedChatCompare ||
        selectedChatCompare._id !== newMessageReceived.chat?._id
      ) {
        if (!notification.find((n) => n._id === newMessageReceived._id)) {
          setNotification([newMessageReceived, ...notification]);
          setFetchAgain(!fetchAgain);
        }
      } else {
        setMessages((prev) => [...prev, newMessageReceived]);
        setFetchAgain(!fetchAgain);
      }
    };

    socket.on("message received", handleMessageReceived);

    return () => {
      if (socket) {
        socket.off("message received", handleMessageReceived);
      }
    };
  }, [notification, fetchAgain, selectedChatCompare]);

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
              placeholder="Type a message... (Press Enter to send, Shift+Enter for new line)"
              value={newMessage}
              onChange={typingHandler}
              onKeyPress={handleKeyPress}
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
              isDisabled={!newMessage.trim() || loading}
              _hover={{ bg: "#064e47" }}
              title="Send message"
              aria-label="Send message"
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
