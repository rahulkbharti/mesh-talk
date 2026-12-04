import { useEffect, useRef, useState } from "react";
import { Box, IconButton, TextField, Typography } from "@mui/material";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import KeyboardArrowDownRoundedIcon from "@mui/icons-material/KeyboardArrowDownRounded";
import { MAX_MESSAGE_LENGTH, STATUS } from "../../hooks/useWebRTC";
import { tokens } from "../../utils/theme";
import { NameAvatar } from "./parts";
import { icebreakers } from "./chatUtils";

const time = (d) => d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

function Bubble({ msg, overlay }) {
  if (msg.from === "system") {
    return (
      <Typography
        variant="caption"
        sx={{
          alignSelf: "center",
          px: 1.5,
          py: 0.5,
          borderRadius: 999,
          bgcolor: overlay ? tokens.glass : "rgba(255,255,255,0.05)",
          color: "text.secondary",
          fontWeight: 600,
          textAlign: "center",
        }}
      >
        {msg.text}
      </Typography>
    );
  }
  const me = msg.from === "me";
  return (
    <Box sx={{ alignSelf: me ? "flex-end" : "flex-start", maxWidth: "82%" }}>
      <Box
        sx={{
          px: 1.75,
          py: 1,
          borderRadius: "18px",
          borderBottomRightRadius: me ? 6 : 18,
          borderBottomLeftRadius: me ? 18 : 6,
          background: me ? tokens.gradient : overlay ? "rgba(30, 26, 38, 0.82)" : tokens.surfaceRaised,
          backdropFilter: overlay ? "blur(10px)" : "none",
          color: "#fff",
          wordBreak: "break-word",
          whiteSpace: "pre-wrap",
          fontSize: 15,
          lineHeight: 1.45,
        }}
      >
        {msg.text}
      </Box>
      {!overlay && (
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ display: "block", mt: 0.5, px: 0.5, textAlign: me ? "right" : "left", fontSize: 11 }}
        >
          {time(msg.timestamp)}
        </Typography>
      )}
    </Box>
  );
}

function Typing({ name, overlay }) {
  return (
    <Box
      sx={{
        alignSelf: "flex-start",
        display: "flex",
        alignItems: "center",
        gap: 1,
        px: 1.5,
        py: 0.75,
        borderRadius: 999,
        bgcolor: overlay ? tokens.glass : "rgba(255,255,255,0.05)",
      }}
    >
      <Box sx={{ display: "flex", gap: 0.4 }}>
        {[0, 0.15, 0.3].map((d) => (
          <Box
            key={d}
            sx={{
              width: 5,
              height: 5,
              borderRadius: "50%",
              bgcolor: "text.secondary",
              animation: `typing 1.2s ${d}s infinite`,
              "@keyframes typing": { "0%, 80%, 100%": { opacity: 0.3 }, "40%": { opacity: 1 } },
            }}
          />
        ))}
      </Box>
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
        {name} is typing…
      </Typography>
    </Box>
  );
}

function Icebreakers({ partner, onPick, overlay }) {
  return (
    <Box
      sx={{
        display: "flex",
        gap: 1,
        flexWrap: overlay ? "nowrap" : "wrap",
        justifyContent: overlay ? "flex-start" : "center",
        overflowX: overlay ? "auto" : "visible",
        scrollbarWidth: "none",
        "&::-webkit-scrollbar": { display: "none" },
      }}
    >
      {icebreakers(partner?.commonInterests).map((text) => (
        <Box
          key={text}
          component="button"
          type="button"
          onClick={() => onPick(text)}
          sx={{
            flexShrink: 0,
            font: "inherit",
            fontSize: 13,
            fontWeight: 600,
            color: "text.primary",
            cursor: "pointer",
            px: 1.5,
            py: 0.75,
            borderRadius: 999,
            border: `1px solid ${tokens.borderStrong}`,
            bgcolor: overlay ? tokens.glass : "transparent",
            backdropFilter: overlay ? "blur(10px)" : "none",
            "&:hover": { borderColor: tokens.primaryText, bgcolor: "rgba(99, 102, 241, 0.12)" },
          }}
        >
          {text}
        </Box>
      ))}
    </Box>
  );
}

/**
 * Chat transcript.
 * - "panel": scrollable list with timestamps (desktop sidebar, mobile text mode)
 * - "overlay": the last few messages floating over the video (mobile video mode)
 */
export function MessageList({ messages, partner, partnerTyping, status, onSend, variant = "panel", sx }) {
  const overlay = variant === "overlay";
  const scrollRef = useRef(null);
  // Follow new messages only while the reader is at the bottom, so scrolling up
  // to reread isn't interrupted. Otherwise offer a "new messages" jump button.
  const atBottomRef = useRef(true);
  const [unseen, setUnseen] = useState(false);
  const prevCountRef = useRef(messages.length);
  const connected = status === STATUS.CONNECTED;

  const scrollToBottom = (smooth = false) => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
    atBottomRef.current = true;
    setUnseen(false);
  };

  useEffect(() => {
    const added = messages.length > prevCountRef.current;
    prevCountRef.current = messages.length;
    const sentByMe = added && messages[messages.length - 1]?.from === "me";
    if (atBottomRef.current || sentByMe) scrollToBottom();
    else if (added) setUnseen(true);
  }, [messages, partnerTyping]);

  // A new chat starts at the bottom.
  useEffect(() => {
    if (messages.length === 0) {
      atBottomRef.current = true;
      setUnseen(false);
    }
  }, [messages.length]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    atBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
    if (atBottomRef.current) setUnseen(false);
  };

  const empty = messages.length === 0 && !partnerTyping;

  return (
    <Box sx={{ position: "relative", display: "flex", flexDirection: "column", minHeight: 0, ...sx }}>
      <Box
        ref={scrollRef}
        onScroll={onScroll}
        aria-live="polite"
        sx={{
          flex: "1 1 auto",
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
          gap: 1,
          overflowY: "auto",
          overscrollBehavior: "contain",
          WebkitOverflowScrolling: "touch",
          p: overlay ? 0 : 2,
          ...(overlay && {
            pt: 3,
            maskImage: "linear-gradient(to bottom, transparent 0, #000 28px)",
            WebkitMaskImage: "linear-gradient(to bottom, transparent 0, #000 28px)",
            scrollbarWidth: "none",
            "&::-webkit-scrollbar": { display: "none" },
          }),
        }}
      >
        {empty ? (
          connected ? (
            <Box sx={{ my: overlay ? 0 : "auto", textAlign: "center", display: "flex", flexDirection: "column", gap: 1.5 }}>
              {!overlay && (
                <>
                  <Box sx={{ display: "flex", justifyContent: "center" }}>
                    <NameAvatar name={partner?.username} size={56} />
                  </Box>
                  <Typography sx={{ fontWeight: 700 }}>Say hi to {partner?.username} 👋</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Not sure what to say? Tap one:
                  </Typography>
                </>
              )}
              <Icebreakers partner={partner} onPick={onSend} overlay={overlay} />
            </Box>
          ) : (
            !overlay && (
              <Typography variant="body2" color="text.secondary" sx={{ m: "auto", textAlign: "center", maxWidth: 220 }}>
                Your conversation will appear here once you&apos;re connected.
              </Typography>
            )
          )
        ) : (
          <>
            {/* Spacer keeps short conversations at the bottom. (justify-content:
                flex-end would make the top of long ones unreachable by scrolling.) */}
            <Box sx={{ flex: "1 0 auto" }} />
            {messages.map((msg) => (
              <Bubble key={msg.id} msg={msg} overlay={overlay} />
            ))}
            {partnerTyping && <Typing name={partner?.username ?? "Stranger"} overlay={overlay} />}
          </>
        )}
      </Box>
      {unseen && (
        <Box
          component="button"
          type="button"
          onClick={() => scrollToBottom(true)}
          sx={{
            position: "absolute",
            bottom: overlay ? 4 : 12,
            left: "50%",
            transform: "translateX(-50%)",
            display: "flex",
            alignItems: "center",
            gap: 0.5,
            px: 1.5,
            py: 0.5,
            border: 0,
            borderRadius: 999,
            font: "inherit",
            fontSize: 13,
            fontWeight: 700,
            color: "#fff",
            cursor: "pointer",
            background: tokens.gradient,
            boxShadow: tokens.glow,
          }}
        >
          New messages
          <KeyboardArrowDownRoundedIcon sx={{ fontSize: 18 }} />
        </Box>
      )}
    </Box>
  );
}

export function MessageInput({ value, onChange, onSubmit, disabled, sx }) {
  const inputRef = useRef(null);

  return (
    <Box
      component="form"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
        // Keep the field focused so the mobile keyboard stays open after sending.
        inputRef.current?.focus();
      }}
      sx={{ display: "flex", gap: 1, alignItems: "center", ...sx }}
    >
      <TextField
        fullWidth
        size="small"
        autoComplete="off"
        disabled={disabled}
        inputRef={inputRef}
        placeholder={disabled ? "Connect to start chatting" : "Type a message..."}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        inputProps={{ maxLength: MAX_MESSAGE_LENGTH, "aria-label": "Message", enterKeyHint: "send" }}
        sx={{ "& .MuiOutlinedInput-root": { minHeight: 46 } }}
      />
      <IconButton
        type="submit"
        disabled={disabled || !value.trim()}
        aria-label="Send message"
        // Tapping the button would otherwise take focus from the field and close the keyboard.
        onMouseDown={(e) => e.preventDefault()}
        sx={{
          width: 46,
          height: 46,
          flexShrink: 0,
          background: tokens.gradient,
          color: "#fff",
          "&:hover": { background: tokens.gradient, filter: "brightness(1.1)" },
          "&.Mui-disabled": { background: tokens.surfaceRaised, color: "text.secondary" },
        }}
      >
        <SendRoundedIcon />
      </IconButton>
    </Box>
  );
}
