import {
  Button,
  FormControl,
  FormLabel,
  Input,
  InputGroup,
  InputRightElement,
  VStack,
  IconButton,
  HStack,
  Text,
  useMediaQuery,
  useToast,
} from "@chakra-ui/react";
import { AttachmentIcon, ViewIcon, ViewOffIcon } from "@chakra-ui/icons";
import React, { useState } from "react";
import axios from "axios";
import { useHistory } from "react-router-dom";

const Signup = () => {
  const [isSmallScreen] = useMediaQuery("(max-width: 400px)");
  const [show, setShow] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [confirmpassword, setConfirmpassword] = useState("");
  const [password, setPassword] = useState("");
  const [photo, setPhoto] = useState("");
  const [selectedFileName, setSelectedFileName] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const toast = useToast();
  const history = useHistory();

  const handleClick = () => setShow(!show);

  // Compress image before converting to base64
  const compressImage = (file, maxWidth = 400, maxHeight = 400, quality = 0.6, maxSizeKB = 200) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;

          // Calculate new dimensions
          if (width > height) {
            if (width > maxWidth) {
              height = (height * maxWidth) / width;
              width = maxWidth;
            }
          } else {
            if (height > maxHeight) {
              width = (width * maxHeight) / height;
              height = maxHeight;
            }
          }

          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);

          // Try different quality levels to meet size limit
          const tryCompress = (q) => {
            const compressedBase64 = canvas.toDataURL('image/jpeg', q);
            const sizeKB = (compressedBase64.length * 3) / 4 / 1024; // Approximate size in KB
            
            if (sizeKB <= maxSizeKB || q <= 0.3) {
              resolve(compressedBase64);
            } else {
              // Reduce quality and try again
              tryCompress(q - 0.1);
            }
          };

          tryCompress(quality);
        };
        img.onerror = reject;
        img.src = e.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  // ✅ Upload image to Cloudinary
  const handleFileSelect = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid file type",
        description: "Please select an image file",
        status: "error",
        duration: 2000,
        isClosable: true,
        position: "bottom",
      });
      return;
    }

    // Validate file size (max 10MB - will be compressed)
    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please select an image smaller than 10MB (will be compressed)",
        status: "error",
        duration: 2000,
        isClosable: true,
        position: "bottom",
      });
      return;
    }

    setSelectedFileName(file.name);
    setUploading(true);

    try {
      // Check if Cloudinary environment variables are set
      const cloudName = process.env.REACT_APP_CLOUD_NAME;
      const uploadPreset = process.env.REACT_APP_UPLOAD_PRESET;
      const imageApi = process.env.REACT_APP_IMAGE_API;

      if (!cloudName || !uploadPreset || !imageApi) {
        console.warn("Cloudinary environment variables not set. Using compressed base64 upload.");
        
        // Compress and convert image to base64 (max 200KB)
        try {
          const compressedBase64 = await compressImage(file, 400, 400, 0.6, 200);
          setPhoto(compressedBase64);
          
          setUploading(false);
          toast({
            title: "Image ready",
            description: "Compressed image will be uploaded with your profile",
            status: "success",
            duration: 2000,
            isClosable: true,
            position: "bottom",
          });
        } catch (error) {
          console.error("Image compression error:", error);
          setUploading(false);
          toast({
            title: "Image processing error",
            description: error.message || "Could not process image. You can continue without a photo.",
            status: "warning",
            duration: 3000,
            isClosable: true,
            position: "bottom",
          });
          setPhoto("");
          setSelectedFileName("");
        }
        return;
      }

      const data = new FormData();
      data.append("file", file);
      data.append("upload_preset", uploadPreset);
      data.append("cloud_name", cloudName);

      console.log("Uploading to Cloudinary:", imageApi);

      const response = await fetch(imageApi, {
        method: "post",
        body: data,
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Upload response error:", response.status, errorText);
        throw new Error(`Upload failed: ${response.status} ${response.statusText}`);
      }

      const result = await response.json();
      console.log("Upload result:", result);
      
      if (result.url || result.secure_url) {
        const imageUrl = result.url || result.secure_url;
        setPhoto(imageUrl.toString());
        toast({
          title: "Image uploaded successfully",
          status: "success",
          duration: 2000,
          isClosable: true,
          position: "bottom",
        });
      } else if (result.error) {
        throw new Error(result.error.message || "Upload failed");
      } else {
        throw new Error("No URL in response. Response: " + JSON.stringify(result));
      }
    } catch (error) {
      console.error("Upload error:", error);
      
      // Fallback: Use compressed base64 encoding (max 200KB)
      try {
        const compressedBase64 = await compressImage(file, 400, 400, 0.6, 200);
        setPhoto(compressedBase64);
        
        toast({
          title: "Using compressed image",
          description: "Image compressed and ready to upload",
          status: "info",
          duration: 2000,
          isClosable: true,
          position: "bottom",
        });
      } catch (fallbackError) {
        console.error("Fallback upload error:", fallbackError);
        setPhoto("");
        setSelectedFileName("");
        toast({
          title: "Image upload failed",
          description: "You can continue without a profile picture. " + (fallbackError.message || "Please try a smaller image."),
          status: "warning",
          duration: 4000,
          isClosable: true,
          position: "bottom",
        });
      }
    } finally {
      setUploading(false);
    }
  };

  // ✅ Submit signup data to backend
  const submitHandler = async () => {
    // Prevent submission if image is still uploading
    if (uploading) {
      toast({
        title: "Please wait",
        description: "Image is still uploading. Please wait...",
        status: "warning",
        duration: 2000,
        isClosable: true,
        position: "bottom",
      });
      return;
    }

    setLoading(true);

    // Photo is optional - can proceed without it
    const photoToSend = photo || "";

    if (!name || !email || !password || !confirmpassword) {
      toast({
        title: "Please fill all fields",
        status: "warning",
        duration: 2000,
        isClosable: true,
        position: "bottom",
      });
      setLoading(false);
      return;
    }

    if (password !== confirmpassword) {
      toast({
        title: "Passwords do not match",
        status: "warning",
        duration: 2000,
        isClosable: true,
        position: "bottom",
      });
      setLoading(false);
      return;
    }

    try {
      const config = { headers: { "Content-Type": "application/json" } };

      // ✅ call your backend endpoint
      const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:8081";
      const { data } = await axios.post(
        `${API_BASE_URL}/api/user`,
        { name, email, password, photo: photoToSend }, 
        config
      );

      localStorage.setItem("userInfo", JSON.stringify(data));

      toast({
        title: "Registration successful",
        status: "success",
        duration: 2000,
        isClosable: true,
        position: "bottom",
      });

      setTimeout(() => {
        setLoading(false);
        history.push("/chat"); 
      }, 1000);
    } catch (error) {
      toast({
        title: "Error Occurred!",
        description: error.response?.data?.message || "Signup failed",
        status: "error",
        duration: 3000,
        isClosable: true,
        position: "bottom",
      });
      setLoading(false);
    }
  };

  return (
    <VStack spacing="4px">
      {/* Name */}
      <FormControl id="name" isRequired mb="3" borderColor="black">
        <FormLabel>Name</FormLabel>
        <Input
          placeholder="Enter your name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </FormControl>

      {/* Email */}
      <FormControl id="email" isRequired mb="3" borderColor="black">
        <FormLabel>Email</FormLabel>
        <Input
          placeholder="Enter your email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </FormControl>

      {/* Password */}
      <FormControl id="password" isRequired mb="3" borderColor="black">
        <FormLabel>Password</FormLabel>
        <InputGroup borderColor="black">
          <Input
            type={show ? "text" : "password"}
            placeholder="Enter password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <InputRightElement>
            <IconButton
              aria-label={show ? "Hide Password" : "Show Password"}
              icon={show ? <ViewOffIcon /> : <ViewIcon />}
              onClick={handleClick}
              bg="transparent"
              _hover={{ boxShadow: "none", transition: "none" }}
            />
          </InputRightElement>
        </InputGroup>
      </FormControl>

      {/* Confirm Password */}
      <FormControl id="confirm-password" isRequired mb="3" borderColor="black">
        <FormLabel>Confirm Password</FormLabel>
        <Input
          type="password"
          placeholder="Confirm your password"
          value={confirmpassword}
          onChange={(e) => setConfirmpassword(e.target.value)}
        />
      </FormControl>

      {/* Upload Profile Photo */}
      <FormLabel alignSelf="start">Upload Profile Photo</FormLabel>
      <FormControl
        id="pic"
        mb="3"
        borderColor="black"
        borderWidth="1px"
        borderRadius="md"
        p="3"
      >
        <label htmlFor="file-upload" style={{ cursor: uploading ? "not-allowed" : "pointer", opacity: uploading ? 0.6 : 1 }}>
          <input
            id="file-upload"
            type="file"
            accept="image/*"
            style={{ display: "none" }}
            onChange={handleFileSelect}
            disabled={uploading}
          />
          <HStack spacing="2" alignItems="center">
            <AttachmentIcon />
            {uploading && (
              <Text fontSize="sm" color="blue.500">
                Uploading...
              </Text>
            )}
          </HStack>
        </label>
        {selectedFileName && (
          <Text fontSize="sm" color={uploading ? "gray.500" : "black"}>
            {selectedFileName} {uploading && "(uploading...)"}
          </Text>
        )}
        {photo && !uploading && (
          <Text fontSize="xs" color="green.500" mt={1}>
            ✓ Image uploaded successfully
          </Text>
        )}
      </FormControl>

      {/* Submit Button */}
      <Button
        bg="black"
        color="white"
        _hover={{ boxShadow: "none", transition: "none" }}
        onClick={submitHandler}
        isLoading={loading}
        isDisabled={uploading}
        fontSize={isSmallScreen ? "15px" : "18px"}
        width={isSmallScreen ? "85%" : "70%"}
      >
        Sign Up
      </Button>
    </VStack>
  );
};

export default Signup;
