import React, { useEffect, useState } from "react";
import { ChatState } from "../context/chatProvider";
import { Box, Button, Stack, Text, useMediaQuery, useToast, Tabs, TabList, TabPanels, Tab, TabPanel } from "@chakra-ui/react";
import { AddIcon } from "@chakra-ui/icons";
import GroupChatModal from "./GroupChatModal";
import AddUserModal from "./AddUserModal";
import UsersList from "./UsersList";
import { api } from "../utils/api";
import { getSender } from "../config/ChatLogics";

const MyChats = ({ fetchAgain }) => {
  const [loggedUser, setLoggedUser] = useState();
  const { selectedChat, setSelectedChat, chats, setChats } = ChatState();
  const [isVerySmallScreen] = useMediaQuery("(max-width: 300px)");
  const [isSmallScreen] = useMediaQuery("(max-width: 405px)");
  const [isMediumScreen] = useMediaQuery("(min-width: 700px) and (max-width:980px)");
  const [refreshUsers, setRefreshUsers] = useState(0);
  const toast = useToast();

  const fetchChats = async () => {
    try {
      const { data } = await api.get("/chat");
      if (data && Array.isArray(data) && data.length > 0) {
        setChats(data);
      } else {
        setChats([]);
      }
    } catch (error) {
      console.error("Error fetching chats:", error);
      toast({
        title: "Error Loading Chats",
        description: error.response?.data?.message || "Failed to load chats. Please try again.",
        status: "error",
        duration: 3000,
        isClosable: true,
        position: "bottom-left",
      });
      setChats([]);
    }
  };

  useEffect(() => {
    setLoggedUser(JSON.parse(localStorage.getItem("userInfo")));
    fetchChats();
  }, [fetchAgain]);

  return (
    <Box
      display={{ base: selectedChat ? "none" : "flex", md: "flex" }}
      flexDir="column"
      alignItems="center"
      p={3}
      bg="white"
      w={{ base: "100%", md: isMediumScreen ? "40%" : "31%" }}
      borderRadius="lg"
      borderWidth="2px"
      boxShadow="0 0 10px #020161f1"
      h="100%"
      maxH="100vh"
      overflow="hidden"
    >
      {/* Header - Fixed */}
      <Box
        pb={3}
        px={2}
        fontSize={
          isSmallScreen
            ? isVerySmallScreen
              ? "15px"
              : "20px"
            : isMediumScreen
            ? "25px"
            : "30px"
        }
        display="flex"
        w="100%"
        justifyContent="space-between"
        alignItems="center"
        flexShrink={0}
      >
        My Chats
        <Box display="flex" gap={2} flexWrap="wrap">
          <AddUserModal onUserAdded={() => setRefreshUsers(prev => prev + 1)}>
            <Button
              display="flex"
              fontSize={isVerySmallScreen ? "10px" : isSmallScreen ? "12px" : "15px"}
              rightIcon={<AddIcon />}
              bg="blue.600"
              color="white"
              size={isVerySmallScreen ? "sm" : "md"}
            >
              {isVerySmallScreen ? "User" : "New User"}
            </Button>
          </AddUserModal>
          <GroupChatModal>
            <Button
              display="flex"
              fontSize={isVerySmallScreen ? "10px" : isSmallScreen ? "12px" : "15px"}
              rightIcon={<AddIcon />}
              bg="green.600"
              color="white"
              size={isVerySmallScreen ? "sm" : "md"}
            >
              {isVerySmallScreen ? "Group" : "New Group"}
            </Button>
          </GroupChatModal>
        </Box>
      </Box>

      {/* Tabs for Chats and Users - Scrollable */}
      <Tabs 
        isFitted 
        variant="enclosed" 
        w="100%" 
        flex="1" 
        display="flex" 
        flexDir="column" 
        minH={0}
        overflow="hidden"
      >
        <TabList mb="1em" flexShrink={0}>
          <Tab fontSize={isSmallScreen ? "12px" : "14px"}>Chats</Tab>
          <Tab fontSize={isSmallScreen ? "12px" : "14px"}>Users</Tab>
        </TabList>
        <TabPanels 
          flex="1" 
          display="flex" 
          flexDir="column" 
          overflow="hidden"
          minH={0}
        >
          {/* Chats Tab */}
          <TabPanel 
            p={0} 
            flex="1" 
            display="flex" 
            flexDir="column" 
            overflow="hidden"
            minH={0}
          >
            <Box
              display="flex"
              flexDir="column"
              p={2}
              bg="#F8F8F8"
              w="100%"
              h="100%"
              borderRadius="lg"
              overflowY="auto"
              overflowX="hidden"
              sx={{
                "&::-webkit-scrollbar": { 
                  display: "none",
                },
                scrollbarWidth: "none",
              }}
            >
              {chats && chats.length > 0 ? (
                <Stack spacing={2}>
                  {chats.map((chat) => (
                    <Box
                      key={chat._id}
                      onClick={() => setSelectedChat(chat)}
                      cursor="pointer"
                      bg={selectedChat === chat ? "#38B2AC" : "#E8E8E8"}
                      color={selectedChat === chat ? "white" : "black"}
                      px={3}
                      py={2}
                      borderRadius="lg"
                    >
                      <Text fontWeight="normal">
                        {!chat.isGroupChat
                          ? getSender(loggedUser, chat.users)
                          : chat.chatName}
                      </Text>
                      {chat.latestMessage && (
                        <Text
                          fontSize="xs"
                          whiteSpace="pre-line"
                          overflow="hidden"
                          textOverflow="ellipsis"
                        >
                          {chat.latestMessage.content
                            .replace(/<br>/g, "\n")
                            .split("\n")[0]
                            .substring(0, 51)}
                          {chat.latestMessage.content.length > 50 && " ..."}
                        </Text>
                      )}
                    </Box>
                  ))}
                </Stack>
              ) : (
                <Box display="flex" justifyContent="center" alignItems="center" h="100%">
                  <Text color="gray.500">No chats yet. Start a conversation!</Text>
                </Box>
              )}
            </Box>
          </TabPanel>

          {/* Users Tab */}
          <TabPanel 
            p={0} 
            flex="1" 
            display="flex" 
            flexDir="column" 
            overflow="hidden"
            minH={0}
          >
            <UsersList 
              key={refreshUsers}
              onUserClick={(chat) => {
                setSelectedChat(chat);
              }}
            />
          </TabPanel>
        </TabPanels>
      </Tabs>
    </Box>
  );
};

export default MyChats;
