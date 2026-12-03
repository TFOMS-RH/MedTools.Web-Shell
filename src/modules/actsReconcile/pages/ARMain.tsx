import { Box, CircularProgress } from "@mui/material";
import { useState } from "react";

export const ARMain = () => {
  const [isLoading, setIsLoading] = useState(true);

  return (
    <Box
      sx={{
        width: "100%",
        height: "calc(100vh - 120px)", // Вычитаем высоту вашего хедера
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
        src="/acts-reconcile" // Прокси в Vite перенаправит на localhost:8011
        title="Акты сверки МТР"
        style={{
          width: "100%",
          height: "100%",
          border: "none",
          display: isLoading ? "none" : "block",
        }}
        onLoad={() => setIsLoading(false)}
      />
    </Box>
  );
};