import { Box, CircularProgress } from "@mui/material";
import { useState, useRef, useEffect } from "react";
import { useAuthStore } from "../../auth/stores/authStore"; 

export const ARMain = () => {
  const [isLoading, setIsLoading] = useState(true);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  
  // Типизируем state (если ругается, что any)
  const accessToken = useAuthStore((state: { accessToken: string | null }) => state.accessToken);

  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  const handleIframeLoad = () => {
    setIsLoading(false);
    
    if (accessToken && iframeRef.current?.contentWindow) {
      console.log("MedTools: Отправка токена в iframe...");
      iframeRef.current.contentWindow.postMessage(
        { type: "AUTH_TOKEN", token: accessToken },
        "*"
      );
    }
  };

  return (
    <Box
      sx={{
        width: "100%",
        height: "calc(100vh - 120px)",
        minHeight: 600,
        position: "relative",
        borderRadius: "var(--mt-radius-card)",
        overflow: "hidden",
        backgroundColor: "var(--mt-canvas)",
      }}
    >
      {isLoading && (
        <Box
          sx={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "var(--mt-surface)",
            zIndex: 1,
          }}
        >
          <CircularProgress />
        </Box>
      )}
      
      <iframe
        ref={iframeRef}
        src="/acts-reconcile"
        title="Акты сверки МТР"
        style={{
          width: "100%",
          height: "100%",
          border: "none",
          display: isLoading ? "none" : "block",
        }}
        onLoad={handleIframeLoad}
      />
    </Box>
  );
};