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
  VStack,
  FormControl,
  FormLabel,
  Switch,
  Text,
  Divider,
  useToast,
  Image,
  Box,
} from "@chakra-ui/react";
import { useState, useEffect } from "react";
import { ChatState } from "../context/chatProvider";
import AIModal from "./AIModal";

const SettingsModal = ({ children }) => {
  const { isOpen, onOpen, onClose } = useDisclosure();
  const { user } = ChatState();
  const toast = useToast();
  
  // Load settings from localStorage
  const loadSettings = () => {
    const saved = localStorage.getItem("chatSettings");
    if (saved) {
      return JSON.parse(saved);
    }
    return {
      notifications: true,
      soundEnabled: true,
      autoRead: false,
      darkMode: false,
    };
  };

  const [settings, setSettings] = useState(loadSettings);

  useEffect(() => {
    setSettings(loadSettings());
  }, [isOpen]);

  const handleSave = () => {
    localStorage.setItem("chatSettings", JSON.stringify(settings));
    
    toast({
      title: "Settings saved",
      status: "success",
      duration: 2000,
      isClosable: true,
      position: "bottom",
    });
    
    onClose();
  };

  return (
    <>
      <span onClick={onOpen}>{children}</span>

      <Modal onClose={onClose} isOpen={isOpen} isCentered>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>Settings</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <VStack spacing={4} align="stretch">
              {/* User Profile Picture and Info */}
              <Box display="flex" flexDir="column" alignItems="center" mb={4}>
                <Image
                  borderRadius="full"
                  boxSize="100px"
                  src={(user?.photo || user?.pic) || "https://via.placeholder.com/100?text=No+Photo"}
                  alt={user?.name || "User"}
                  fallbackSrc="https://via.placeholder.com/100?text=No+Photo"
                  objectFit="cover"
                  mb={2}
                  onError={(e) => {
                    console.log("Settings image error - user data:", user);
                    console.log("Photo field:", user?.photo);
                    console.log("Pic field:", user?.pic);
                    e.target.src = "https://via.placeholder.com/100?text=No+Photo";
                  }}
                />
                <Text fontSize="lg" fontWeight="bold">
                  {user?.name}
                </Text>
                <Text fontSize="sm" color="gray.500">
                  {user?.email}
                </Text>
              </Box>

              <Divider />

              <FormControl display="flex" alignItems="center" justifyContent="space-between">
                <FormLabel htmlFor="notifications" mb="0">
                  Enable Notifications
                </FormLabel>
                <Switch
                  id="notifications"
                  isChecked={settings.notifications}
                  onChange={(e) => setSettings({ ...settings, notifications: e.target.checked })}
                />
              </FormControl>

              <Divider />

              <FormControl display="flex" alignItems="center" justifyContent="space-between">
                <FormLabel htmlFor="sound" mb="0">
                  Sound Notifications
                </FormLabel>
                <Switch
                  id="sound"
                  isChecked={settings.soundEnabled}
                  onChange={(e) => setSettings({ ...settings, soundEnabled: e.target.checked })}
                />
              </FormControl>

              <Divider />

              <FormControl display="flex" alignItems="center" justifyContent="space-between">
                <FormLabel htmlFor="autoRead" mb="0">
                  Auto-read Messages
                </FormLabel>
                <Switch
                  id="autoRead"
                  isChecked={settings.autoRead}
                  onChange={(e) => setSettings({ ...settings, autoRead: e.target.checked })}
                />
              </FormControl>

              <Divider />

              <FormControl display="flex" alignItems="center" justifyContent="space-between">
                <FormLabel htmlFor="darkMode" mb="0">
                  Dark Mode
                </FormLabel>
                <Switch
                  id="darkMode"
                  isChecked={settings.darkMode}
                  onChange={(e) => setSettings({ ...settings, darkMode: e.target.checked })}
                />
              </FormControl>

              <Divider />

              <AIModal>
                <Button colorScheme="purple" width="100%">
                  AI Auto-Response Settings
                </Button>
              </AIModal>

            </VStack>
          </ModalBody>
          <ModalFooter>
            <Button colorScheme="blue" mr={3} onClick={handleSave}>
              Save
            </Button>
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </>
  );
};

export default SettingsModal;

