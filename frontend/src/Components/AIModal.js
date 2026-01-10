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
  Input,
  Select,
} from "@chakra-ui/react";
import { useState, useEffect } from "react";

const AIModal = ({ children }) => {
  const { isOpen, onOpen, onClose } = useDisclosure();
  const toast = useToast();
  
  // Load settings from localStorage
  const loadSettings = () => {
    const saved = localStorage.getItem("aiSettings");
    if (saved) {
      return JSON.parse(saved);
    }
    return {
      enabled: false,
      autoResponse: false,
      model: "gpt-4o",
      responseDelay: 1000,
    };
  };

  const [settings, setSettings] = useState(loadSettings);

  useEffect(() => {
    setSettings(loadSettings());
  }, [isOpen]);

  const handleSave = () => {
    localStorage.setItem("aiSettings", JSON.stringify(settings));
    toast({
      title: "AI Settings saved",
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
          <ModalHeader>AI Auto-Response Settings</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <VStack spacing={4} align="stretch">
              <FormControl display="flex" alignItems="center" justifyContent="space-between">
                <FormLabel htmlFor="aiEnabled" mb="0">
                  Enable AI Assistant
                </FormLabel>
                <Switch
                  id="aiEnabled"
                  isChecked={settings.enabled}
                  onChange={(e) => setSettings({ ...settings, enabled: e.target.checked })}
                />
              </FormControl>

              <Divider />

              <FormControl display="flex" alignItems="center" justifyContent="space-between">
                <FormLabel htmlFor="autoResponse" mb="0">
                  Auto-Response Mode
                </FormLabel>
                <Switch
                  id="autoResponse"
                  isChecked={settings.autoResponse}
                  onChange={(e) => setSettings({ ...settings, autoResponse: e.target.checked })}
                  isDisabled={!settings.enabled}
                />
              </FormControl>

              <Text fontSize="xs" color="gray.500">
                When enabled, AI will automatically respond to messages
              </Text>

              <Divider />

              <FormControl>
                <FormLabel htmlFor="model">AI Model</FormLabel>
                <Select
                  id="model"
                  value={settings.model}
                  onChange={(e) => setSettings({ ...settings, model: e.target.value })}
                  isDisabled={!settings.enabled}
                >
                  <option value="gpt-4o">GPT-4o</option>
                  <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
                </Select>
              </FormControl>

              <FormControl>
                <FormLabel htmlFor="delay">Response Delay (ms)</FormLabel>
                <Input
                  id="delay"
                  type="number"
                  value={settings.responseDelay}
                  onChange={(e) => setSettings({ ...settings, responseDelay: parseInt(e.target.value) || 1000 })}
                  isDisabled={!settings.enabled}
                  min={0}
                  max={10000}
                />
              </FormControl>

              <Divider />

              <Text fontSize="sm" color="gray.600">
                Note: AI responses require OpenAI API key to be configured on the server.
              </Text>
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

export default AIModal;

