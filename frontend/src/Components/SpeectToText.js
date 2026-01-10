import { Button, useToast } from "@chakra-ui/react";
import { faMicrophone } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import React, { useCallback, useEffect, useState } from "react";
import SpeechRecognition, {
  useSpeechRecognition,
} from "react-speech-recognition";

const SpeechToText = ({ onSpeechResult }) => {
  const { listening, transcript, resetTranscript, browserSupportsSpeechRecognition } = useSpeechRecognition();
  const [isSupported, setIsSupported] = useState(false);
  const toast = useToast();

  useEffect(() => {
    setIsSupported(browserSupportsSpeechRecognition);
    if (!browserSupportsSpeechRecognition) {
      console.warn("Speech recognition is not supported in this browser");
    }
  }, [browserSupportsSpeechRecognition]);

  const toggleListening = useCallback(() => {
    if (!isSupported) {
      toast({
        title: "Not Supported",
        description: "Speech recognition is not supported in this browser",
        status: "warning",
        duration: 2000,
        isClosable: true,
        position: "bottom",
      });
      return;
    }

    if (listening) {
      SpeechRecognition.stopListening();
      if (transcript.trim()) {
        onSpeechResult(transcript);
      }
      resetTranscript();
    } else {
      try {
        SpeechRecognition.startListening({ continuous: true, language: "en-US" });
      } catch (error) {
        console.error("Error starting speech recognition:", error);
        toast({
          title: "Error",
          description: "Failed to start voice recording",
          status: "error",
          duration: 2000,
          isClosable: true,
          position: "bottom",
        });
      }
    }
  }, [listening, transcript, onSpeechResult, resetTranscript, isSupported, toast]);

  return (
    <div>
      <Button
        bg={listening ? "#dc3545" : "#075e54"}
        onClick={toggleListening}
        borderRadius={"50%"}
        p={0}
        ml={1}
        title={listening ? "Stop recording" : "Start voice recording"}
        isDisabled={!isSupported}
        _hover={{ bg: listening ? "#c82333" : "#064e47" }}
      >
        <FontAwesomeIcon
          icon={faMicrophone}
          style={{
            color: "white",
            animation: listening ? "pulse 1s infinite" : "none",
          }}
        />
      </Button>
      {listening && (
        <span style={{ fontSize: "10px", color: "red", marginLeft: "4px" }}>
          ●
        </span>
      )}
    </div>
  );
};

export default SpeechToText;
