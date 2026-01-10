import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalBody,
  ModalCloseButton,
  Button,
  useDisclosure,
  FormControl,
  FormLabel,
  Input,
  useToast,
  Box,
  useMediaQuery,
  VStack,
} from "@chakra-ui/react";
import { useState } from "react";
import { ChatState } from "../context/chatProvider.js";
import { api } from "../utils/api";
import axios from "axios";

const AddUserModal = ({ children, onUserAdded }) => {
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const toast = useToast();
  const { user } = ChatState();
  const [isSmallScreen] = useMediaQuery("(max-width: 500px)");
  const [isVerySmallScreen] = useMediaQuery("(max-width: 370px)");

  const handleSubmit = async () => {
    if (!name || !email || !password) {
      toast({
        title: "Please fill all fields",
        status: "warning",
        duration: 2000,
        isClosable: true,
        position: "top",
      });
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      toast({
        title: "Invalid email",
        description: "Please enter a valid email address",
        status: "warning",
        duration: 2000,
        isClosable: true,
        position: "top",
      });
      return;
    }

    try {
      setLoading(true);
      const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:8081";
      const config = { headers: { "Content-Type": "application/json" } };

      const { data } = await axios.post(
        `${API_BASE_URL}/api/user`,
        { name, email, password, photo: "" },
        config
      );

      toast({
        title: "User added successfully",
        description: `${name} has been added to the system`,
        status: "success",
        duration: 2000,
        isClosable: true,
        position: "top",
      });

      // Reset form
      setName("");
      setEmail("");
      setPassword("");
      onClose();

      // Callback to refresh user list if provided
      if (onUserAdded) {
        onUserAdded();
      }
    } catch (error) {
      console.error("Error adding user:", error);
      toast({
        title: "Failed to add user",
        description: error.response?.data?.message || error.message || "Please try again",
        status: "error",
        duration: 3000,
        isClosable: true,
        position: "top",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <span onClick={onOpen}>{children}</span>

      <Modal onClose={onClose} isOpen={isOpen} isCentered>
        <ModalOverlay />
        <ModalContent
          w={isSmallScreen ? (isVerySmallScreen ? "90%" : "70%") : "50%"}
        >
          <ModalHeader
            fontSize={isSmallScreen ? "15px" : "30px"}
            fontWeight="bold"
            display="flex"
            justifyContent="center"
          >
            Add New User
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody display="flex" flexDir="column" alignItems="center">
            <VStack spacing={4} w="100%">
              <FormControl isRequired>
                <FormLabel>Name</FormLabel>
                <Input
                  placeholder="Enter user name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  borderColor="black"
                />
              </FormControl>

              <FormControl isRequired>
                <FormLabel>Email</FormLabel>
                <Input
                  type="email"
                  placeholder="Enter user email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  borderColor="black"
                />
              </FormControl>

              <FormControl isRequired>
                <FormLabel>Password</FormLabel>
                <Input
                  type="password"
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  borderColor="black"
                />
              </FormControl>
            </VStack>
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" mr={3} onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              bg="#ed8b0c"
              color="white"
              isLoading={loading}
            >
              Add User
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </>
  );
};

export default AddUserModal;

