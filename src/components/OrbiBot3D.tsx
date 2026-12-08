"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";

interface OrbiBot3DProps {
  onClick?: () => void;
  isThinking?: boolean;
  isOpen?: boolean;
  size?: number;
}

export default function OrbiBot3D({
  onClick,
  isThinking = false,
  isOpen = false,
  size = 110,
}: OrbiBot3DProps) {
  const [eyeOffset, setEyeOffset] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);
  const [isBlinking, setIsBlinking] = useState(false);

  // 1. Live Mouse-Tracking Eyes
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 7;
      const y = (e.clientY / window.innerHeight - 0.5) * 5;
      setEyeOffset({ x, y });
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  // 2. Natural Blinking Loop
  useEffect(() => {
    const interval = setInterval(() => {
      setIsBlinking(true);
      setTimeout(() => setIsBlinking(false), 160);
    }, 3400);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end select-none">
      {/* Floating Speech Pill on Hover or Thinking */}
      <motion.div
        initial={{ opacity: 0, y: 8, scale: 0.85 }}
        animate={{
          opacity: isHovered || isThinking ? 1 : 0,
          y: isHovered || isThinking ? 0 : 8,
          scale: isHovered || isThinking ? 1 : 0.85,
        }}
        transition={{ type: "spring", stiffness: 320, damping: 20 }}
        className="pointer-events-none mb-2 flex items-center gap-1.5 rounded-full border border-cyan-400/40 bg-slate-900/95 px-3.5 py-1.5 text-xs font-bold tracking-wide text-white shadow-xl"
      >
        <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-400" />
        {isThinking
          ? "ORBI is thinking..."
          : isOpen
            ? "Close ORBI"
            : "Hey! Ask ORBI ✨"}
      </motion.div>

      {/* Interactive 3D Floating Robot Button */}
      <motion.button
        type="button"
        onClick={onClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        whileHover={{ scale: 1.09 }}
        whileTap={{ scale: 0.93 }}
        animate={{ y: [0, -9, 0] }}
        transition={{
          y: { duration: 2.6, repeat: Infinity, ease: "easeInOut" },
        }}
        className="group relative cursor-pointer focus:outline-none"
        aria-label="Open ORBI AI Assistant"
      >
        {/* Soft Ambient Glow Behind Bot */}
        <div
          className={`absolute inset-2 rounded-full blur-xl transition-opacity duration-300 ${
            isThinking
              ? "bg-cyan-400/50 opacity-100"
              : "bg-orange-400/40 opacity-75 group-hover:opacity-100"
          }`}
        />

        {/* 3D Glossy Layered SVG Mascot */}
        <svg
          width={size}
          height={size}
          viewBox="0 0 200 220"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="relative drop-shadow-[0_14px_18px_rgba(0,0,0,0.35)]"
        >
          <defs>
            <radialGradient id="orbiHeadGrad" cx="35%" cy="25%" r="75%">
              <stop offset="0%" stopColor="#FFD29D" />
              <stop offset="45%" stopColor="#F59B56" />
              <stop offset="100%" stopColor="#C85D24" />
            </radialGradient>

            <radialGradient id="orbiBodyGrad" cx="35%" cy="25%" r="75%">
              <stop offset="0%" stopColor="#FFB876" />
              <stop offset="55%" stopColor="#E97D38" />
              <stop offset="100%" stopColor="#B84B18" />
            </radialGradient>

            <linearGradient id="visorGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#1E242B" />
              <stop offset="100%" stopColor="#090C10" />
            </linearGradient>

            <radialGradient id="cyanGlow" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#E0FFFF" />
              <stop offset="60%" stopColor="#7DF9FF" />
              <stop offset="100%" stopColor="#22D3EE" />
            </radialGradient>

            <linearGradient id="flameGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFF066" />
              <stop offset="55%" stopColor="#FF8A00" />
              <stop offset="100%" stopColor="#FF2E00" />
            </linearGradient>

            <linearGradient id="white3D" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#CBD5E1" />
            </linearGradient>
          </defs>

          {/* === JETPACK THRUSTER FLAMES (Animated) === */}
          <motion.g
            animate={{ scaleY: [0.85, 1.22, 0.9], opacity: [0.85, 1, 0.85] }}
            transition={{ duration: 0.35, repeat: Infinity, ease: "easeInOut" }}
            style={{ originX: "100px", originY: "155px" }}
          >
            <path d="M62 152 L48 182 L72 165 Z" fill="url(#flameGrad)" />
            <path d="M138 152 L152 182 L128 165 Z" fill="url(#flameGrad)" />
          </motion.g>

          {/* === LEGS === */}
          <rect x="64" y="164" width="26" height="34" rx="13" fill="url(#orbiBodyGrad)" />
          <rect x="110" y="164" width="26" height="34" rx="13" fill="url(#orbiBodyGrad)" />
          <ellipse cx="77" cy="194" rx="14" ry="10" fill="url(#white3D)" />
          <ellipse cx="123" cy="194" rx="14" ry="10" fill="url(#white3D)" />

          {/* === BODY TORSO === */}
          <rect x="66" y="114" width="68" height="62" rx="22" fill="url(#orbiBodyGrad)" />
          <ellipse cx="84" cy="122" rx="16" ry="5" fill="#FFFFFF" opacity="0.28" />

          {/* Glowing Cyan Chest Panel */}
          <motion.rect
            x="77"
            y="126"
            width="46"
            height="28"
            rx="10"
            fill="url(#cyanGlow)"
            stroke="#38BDF8"
            strokeWidth="2"
            animate={{ opacity: isThinking ? [0.6, 1, 0.6] : 1 }}
            transition={{ duration: 0.8, repeat: Infinity }}
          />

          {/* Metallic Belt Buckle */}
          <rect x="92" y="159" width="16" height="14" rx="6" fill="#94A3B8" />
          <circle cx="100" cy="166" r="3" fill="#334155" />

          {/* === LEFT ARM (Waves on Hover!) === */}
          <motion.g
            animate={
              isHovered
                ? { rotate: [0, -24, 10, -20, 0] }
                : { rotate: [0, -5, 0] }
            }
            transition={{
              duration: isHovered ? 0.9 : 2.5,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            style={{ originX: "68px", originY: "128px" }}
          >
            <rect x="34" y="112" width="32" height="22" rx="11" fill="url(#orbiBodyGrad)" />
            <circle cx="38" cy="121" r="13" fill="#475569" stroke="#CBD5E1" strokeWidth="3" />
            <circle cx="38" cy="121" r="5" fill="#94A3B8" />
          </motion.g>

          {/* === RIGHT ARM === */}
          <motion.g
            animate={{ rotate: [0, 6, 0] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
            style={{ originX: "132px", originY: "128px" }}
          >
            <rect x="134" y="118" width="30" height="20" rx="10" fill="url(#orbiBodyGrad)" />
            <circle cx="162" cy="128" r="11" fill="url(#white3D)" stroke="#64748B" strokeWidth="2" />
          </motion.g>

          {/* === HEAD GROUP (Subtle Tilt on Hover) === */}
          <motion.g
            animate={{ rotate: isHovered ? -4 : 0 }}
            transition={{ type: "spring", stiffness: 220, damping: 14 }}
            style={{ originX: "100px", originY: "95px" }}
          >
            <line x1="42" y1="74" x2="42" y2="34" stroke="#CBD5E1" strokeWidth="4" strokeLinecap="round" />
            <circle cx="42" cy="32" r="4" fill="#E2E8F0" />
            <line x1="158" y1="74" x2="158" y2="34" stroke="#CBD5E1" strokeWidth="4" strokeLinecap="round" />
            <circle cx="158" cy="32" r="4" fill="#E2E8F0" />

            <rect x="34" y="64" width="14" height="32" rx="7" fill="#FEF08A" stroke="#FFFFFF" strokeWidth="2.5" />
            <rect x="152" y="64" width="14" height="32" rx="7" fill="#FEF08A" stroke="#FFFFFF" strokeWidth="2.5" />

            <rect x="44" y="34" width="112" height="84" rx="34" fill="url(#orbiHeadGrad)" />
            <ellipse cx="86" cy="46" rx="32" ry="7" fill="#FFFFFF" opacity="0.35" />

            <rect x="60" y="49" width="80" height="54" rx="18" fill="url(#visorGrad)" stroke="#334155" strokeWidth="2" />

            {/* === INTERACTIVE GLOWING CYAN EYES & EYEBROWS === */}
            <motion.g
              animate={{
                x: eyeOffset.x,
                y: eyeOffset.y,
                scaleY: isBlinking ? 0.12 : 1,
              }}
              transition={{ type: "spring", stiffness: 280, damping: 22 }}
              style={{ originX: "100px", originY: "78px" }}
            >
              <path
                d={isThinking ? "M72 64 Q81 58 90 64" : "M72 65 Q81 58 90 65"}
                stroke="#7DF9FF"
                strokeWidth="3.5"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d={isThinking ? "M110 66 Q119 63 128 66" : "M110 67 Q119 61 128 66"}
                stroke="#7DF9FF"
                strokeWidth="3.5"
                strokeLinecap="round"
                fill="none"
              />

              <ellipse cx="82" cy="79" rx="8.5" ry="9.5" fill="url(#cyanGlow)" />
              <ellipse cx="118" cy="80" rx="8.5" ry="9" fill="url(#cyanGlow)" />
            </motion.g>
          </motion.g>
        </svg>
      </motion.button>
    </div>
  );
}
