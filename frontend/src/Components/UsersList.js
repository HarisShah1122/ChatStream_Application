import React, { useEffect, useState } from "react";
import { ChatState } from "../context/chatProvider";
import { Box, Text, Stack, useMediaQuery, useToast, Spinner, Avatar } from "@chakra-ui/react";
import { api } from "../utils/api";
import axios from "axios";
import UserListItem from "./UserAvatar/UserListItem";

const UsersList = ({ onUserClick }) => {
  const { user, setSelectedChat, chats, setChats } = ChatState();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isSmallScreen] = useMediaQuery("(max-width: 405px)");
  const [isVerySmallScreen] = useMediaQuery("(max-width: 300px)");
  const toast = useToast();

  const fetchAllUsers = async () => {
    try {
      setLoading(true);
      // Fetch all users by using empty search query
      const { data } = await api.get("/user?search=");
      
      // Filter out current user
      const filteredUsers = Array.isArray(data) 
        ? data.filter(u => (u._id || u.id) !== (user?._id || user?.id))
        : [];
      
      setUsers(filteredUsers);
    } catch (error) {
      console.error("Error fetching users:", error);
      toast({
        title: "Error Loading Users",
        description: error.response?.data?.message || "Failed to load users. Please try again.",
        status: "error",
        duration: 3000,
        isClosable: true,
        position: "bottom-left",
      });
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const handleUserClick = async (selectedUser) => {
    try {
      const config = {
        headers: { 
          "Content-type": "application/json", 
          Authorization: `Bearer ${user.token}` 
        },
      };
      const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:8081";
      const userId = selectedUser._id || selectedUser.id;
      
      const { data } = await axios.post(
        `${API_BASE_URL}/api/chat`,
        { userId },
        config
      );
      
      // Add chat to list if not already present
      if (!chats.find((c) => c._id === data._id)) {
        setChats([data, ...chats]);
      }
      
      setSelectedChat(data);
      
      // Call custom handler if provided
      if (onUserClick) {
        onUserClick(data);
      }
    } catch (error) {
      console.error("Error accessing chat:", error);
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to start chat",
        status: "error",
        duration: 2000,
        isClosable: true,
        position: "bottom",
      });
    }
  };

  useEffect(() => {
    if (user) {
      fetchAllUsers();
    }
  }, [user]);

  return (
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
      {loading ? (
        <Box display="flex" justifyContent="center" alignItems="center" h="100%">
          <Spinner size="xl" />
        </Box>
      ) : users.length > 0 ? (
        <Stack spacing={2}>
          {users.map((userItem) => (
            <Box
              key={userItem._id || userItem.id}
              onClick={() => handleUserClick(userItem)}
              cursor="pointer"
              bg="#E8E8E8"
              color="black"
              px={3}
              py={2}
              borderRadius="lg"
              _hover={{ bg: "#D0D0D0" }}
              display="flex"
              alignItems="center"
              gap={3}
            >
              <Avatar
                size="sm"
                name={userItem.name}
                src={userItem.pic || userItem.photo}
              />
              <Box flex="1">
                <Text fontWeight="semibold" fontSize="sm">
                  {userItem.name}
                </Text>
                <Text fontSize="xs" color="gray.600">
                  {userItem.email}
                </Text>
              </Box>
            </Box>
          ))}
        </Stack>
      ) : (
        <Box display="flex" justifyContent="center" alignItems="center" h="100%">
          <Text color="gray.500">No users found</Text>
        </Box>
      )}
    </Box>
  );
};

export default UsersList;

