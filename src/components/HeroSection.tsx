import React, { useState } from 'react';
import {
  ArrowRight,
  Atom,
  FlaskConical,
  Calendar,
  HeartHandshake,
  Crown,
} from 'lucide-react';
import {
  motion,
  useScroll,
  useTransform,
  useSpring,
  useReducedMotion,
} from 'motion/react';
import { AppLanguage, AppRoute } from './Navbar';
import { CosmicBackdrop } from './CosmicBackdrop';
import { GlowEffect } from './core/glow-effect';
import { TextShimmer } from './core/text-shimmer';
import { TextEffect } from './core/text-effect';
import { KineticHeading } from './core/kinetic-heading';
import { TextLoop } from './core/text-loop';
import { Spotlight } from './core/spotlight';

const HERO_TEXT_LOOP_TRANSITION = {
  type: 'spring' as const,
  stiffness: 900,
  damping: 80,
  mass: 10,
};

const HERO_TEXT_LOOP_VARIANTS = {
  initial: {
    y: 16,
    rotateX: 90,
    opacity: 0,
    filter: 'blur(4px)',
  },
  animate: {
    y: 0,
    rotateX: 0,
    opacity: 1,
    filter: 'blur(0px)',
  },
  exit: {
    y: -16,
    rotateX: -90,
    opacity: 0,
    filter: 'blur(4px)',
  },
};

const HEADING_LINE_VARIANTS = {
  container: {
    hidden: { opacity: 1 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.08 },
    },
  },
  item: {
    hidden: { opacity: 0, y: 28 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.45,
        ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
      },
    },
  },
};

interface HeroSectionProps {
  onOpenJoinModal: (defaultDept?: string) => void;
  onNavigate: (route: AppRoute) => void;
  totalProjectsCount: number;
  totalEventsCount: number;
  lang: AppLanguage;
}

type ShowcaseTabId = 'projects' | 'structure' | 'events' | 'donate';

interface ShowcaseCardItem {
  tag: string;
  title: string;
  description: string;
}

const HeroBackdrop: React.FC = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 overflow-hidden"
  >
    {/* Light Mode: Deep cosmic #05060D top fading smoothly through violet horizon glow into #FAFAFC */}
    <div
      className="absolute inset-x-0 top-0 h-[920px] sm:h-[990px] lg:h-[1050px] dark:hidden"
      style={{
        background:
          'linear-gradient(180deg, #05060D 0%, #060712 42%, #131135 56%, #393391 69%, #7E78E4 79%, #C6C3F5 88%, #ECEBFA 94%, rgba(250, 250, 252, 0) 100%)',
      }}
    />

    {/* Light Mode Zenith Starfield & Occasional Shooting Stars strictly within the dark Hero top sky */}
    <CosmicBackdrop variant="hero-light" />

    {/* Dark Mode: Semi-transparent deep cosmic top letting global CosmicBackdrop stars & Milky Way shine through smoothly into the rich indigo horizon */}
    <div
      className="absolute inset-x-0 top-0 h-[1040px] sm:h-[1080px] lg:h-[1140px] hidden dark:block"
      style={{
        background:
          'linear-gradient(180deg, rgba(5, 6, 13, 0.34) 0%, rgba(7, 8, 21, 0.4) 35%, rgba(20, 16, 59, 0.64) 47%, rgba(42, 32, 120, 0.76) 57%, rgba(35, 26, 99, 0.64) 66%, rgba(18, 17, 43, 0.42) 78%, rgba(11, 12, 22, 0.18) 90%, rgba(7, 8, 18, 0) 100%)',
      }}
    />

    {/* Subtle upper-center zenith depth aura */}
    <div
      className="absolute inset-x-0 top-0 h-[520px]"
      style={{
        background:
          'radial-gradient(ellipse 58% 55% at 50% 8%, rgba(108, 99, 255, 0.14) 0%, rgba(139, 133, 255, 0.04) 48%, rgba(5, 6, 13, 0) 78%)',
      }}
    />

    {/* Giant ethereal "BWAN" background depth wordmark behind H1 */}
    <div className="absolute inset-x-0 top-24 sm:top-[104px] lg:top-[96px] flex justify-center select-none overflow-hidden">
      {/* Light Mode: Soft misty vertical fade melting naturally into zenith sky */}
      <span className="dark:hidden font-display font-extrabold uppercase tracking-[0.08em] leading-none text-[26vw] sm:text-[210px] md:text-[260px] lg:text-[315px] xl:text-[360px] bg-gradient-to-b from-white/[0.055] via-white/[0.02] to-transparent bg-clip-text text-transparent blur-[2.5px]">
        BWAN
      </span>
      {/* Dark Mode: Ethereal soft-fading watermark dissolving seamlessly into starry backdrop */}
      <span
        className="hidden dark:block font-display font-extrabold uppercase tracking-[0.08em] leading-none text-[26vw] sm:text-[210px] md:text-[260px] lg:text-[315px] xl:text-[360px] bg-gradient-to-b from-white/[0.055] via-white/[0.02] to-transparent bg-clip-text text-transparent blur-[1.5px]"
        style={{
          maskImage:
            'linear-gradient(180deg, rgba(0, 0, 0, 0.92) 0%, rgba(0, 0, 0, 0.56) 56%, rgba(0, 0, 0, 0.16) 84%, transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(180deg, rgba(0, 0, 0, 0.92) 0%, rgba(0, 0, 0, 0.56) 56%, rgba(0, 0, 0, 0.16) 84%, transparent 100%)',
        }}
      >
        BWAN
      </span>
    </div>

    {/* Light Mode: Wide Horizon Glow behind CTAs, Tab Bar & Upper 3D Showcase (Unchanged) */}
    <div className="absolute inset-x-0 top-[310px] sm:top-[350px] lg:top-[380px] h-[440px] sm:h-[500px] lg:h-[540px] flex items-center justify-center dark:hidden">
      {/* Main sweeping violet-indigo horizon bloom */}
      <div
        className="w-[130%] max-w-[1680px] h-full"
        style={{
          background:
            'radial-gradient(ellipse 64% 52% at 50% 50%, rgba(108, 99, 255, 0.56) 0%, rgba(139, 133, 255, 0.3) 36%, rgba(56, 189, 248, 0.12) 62%, rgba(5, 6, 13, 0) 82%)',
        }}
      />
      {/* Bright inner horizon core right behind the showcase crest */}
      <div
        className="absolute w-[95%] max-w-[1160px] h-[240px] sm:h-[280px] rounded-full blur-[72px]"
        style={{
          background:
            'radial-gradient(ellipse 68% 58% at 50% 52%, rgba(165, 160, 255, 0.36) 0%, rgba(108, 99, 255, 0.24) 48%, rgba(56, 189, 248, 0.1) 76%, transparent 100%)',
        }}
      />
      {/* Delicate sky-blue lateral horizon shimmer */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 34% 34% at 22% 54%, rgba(56, 189, 248, 0.14) 0%, transparent 72%), radial-gradient(ellipse 34% 34% at 78% 54%, rgba(56, 189, 248, 0.14) 0%, transparent 72%)',
        }}
      />
    </div>

    {/* Dark Mode Layer 1: Wide Backdrop Radial Glow (#6C63FF 62% + vivid #9333EA + subtle #38BDF8 edge shimmer) */}
    <div
      className="absolute inset-x-0 w-full top-[290px] sm:top-[315px] lg:top-[340px] h-[600px] sm:h-[650px] lg:h-[700px] hidden dark:block"
      style={{
        background:
          'radial-gradient(ellipse 68% 48% at 50% 46%, rgba(108, 99, 255, 0.62) 0%, rgba(147, 51, 234, 0.38) 32%, rgba(79, 70, 229, 0.18) 54%, rgba(10, 11, 18, 0) 76%), radial-gradient(ellipse 46% 36% at 30% 48%, rgba(147, 51, 234, 0.3) 0%, rgba(108, 99, 255, 0.12) 48%, rgba(10, 11, 18, 0) 76%), radial-gradient(ellipse 46% 36% at 70% 48%, rgba(108, 99, 255, 0.3) 0%, rgba(147, 51, 234, 0.12) 48%, rgba(10, 11, 18, 0) 76%), radial-gradient(ellipse 30% 28% at 12% 50%, rgba(56, 189, 248, 0.16) 0%, rgba(56, 189, 248, 0.04) 48%, rgba(10, 11, 18, 0) 75%), radial-gradient(ellipse 30% 28% at 88% 50%, rgba(56, 189, 248, 0.16) 0%, rgba(56, 189, 248, 0.04) 48%, rgba(10, 11, 18, 0) 75%)',
      }}
    />

    {/* Dark Mode Layer 2: Full-Width Luminous Horizon Band (from-[#4F46E5] via-[#8B5CF6] to-[#6C63FF]) + #C4B5FD Core */}
    <div className="absolute inset-x-0 w-full top-[430px] sm:top-[420px] lg:top-[460px] h-[560px] sm:h-[580px] lg:h-[620px] hidden dark:block">
      {/* Full-width luminous horizon ribbon fading smoothly into #0A0B12 without hard seams */}
      <div
        className="w-full h-full bg-gradient-to-r from-[#4F46E5] via-[#8B5CF6] to-[#6C63FF] opacity-90"
        style={{
          maskImage:
            'linear-gradient(180deg, transparent 0%, rgba(0, 0, 0, 0.04) 8%, rgba(0, 0, 0, 0.24) 16%, rgba(0, 0, 0, 0.64) 23%, rgba(0, 0, 0, 0.92) 29%, rgba(0, 0, 0, 0.78) 36%, rgba(0, 0, 0, 0.48) 47%, rgba(0, 0, 0, 0.2) 63%, rgba(0, 0, 0, 0.05) 81%, transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(180deg, transparent 0%, rgba(0, 0, 0, 0.04) 8%, rgba(0, 0, 0, 0.24) 16%, rgba(0, 0, 0, 0.64) 23%, rgba(0, 0, 0, 0.92) 29%, rgba(0, 0, 0, 0.78) 36%, rgba(0, 0, 0, 0.48) 47%, rgba(0, 0, 0, 0.2) 63%, rgba(0, 0, 0, 0.05) 81%, transparent 100%)',
        }}
      />
      {/* Luminous #C4B5FD horizon core blooming right behind the 3D showcase crest */}
      <div
        className="absolute inset-x-0 top-[19%] h-[115px] sm:h-[130px] lg:h-[140px] blur-[28px]"
        style={{
          background:
            'radial-gradient(ellipse 64% 56% at 50% 50%, rgba(196, 181, 253, 0.78) 0%, rgba(139, 92, 246, 0.52) 40%, rgba(108, 99, 255, 0.22) 70%, rgba(10, 11, 18, 0) 100%)',
        }}
      />
      {/* Crisp full-width luminous crest line hugging the horizon edge */}
      <div
        className="absolute -inset-x-12 top-[25%] h-[38px] sm:h-[44px] blur-[14px]"
        style={{
          background:
            'linear-gradient(90deg, rgba(79, 70, 229, 0.24) 0%, rgba(139, 92, 246, 0.58) 22%, rgba(196, 181, 253, 0.88) 50%, rgba(108, 99, 255, 0.58) 78%, rgba(56, 189, 248, 0.2) 100%)',
        }}
      />
    </div>

    {/* Ultra-fine benzene hexagonal lattice fading smoothly toward both edges */}
    <div
      className="absolute inset-x-0 top-[140px] sm:top-[170px] h-[640px] sm:h-[700px] lg:h-[740px]"
      style={{
        maskImage:
          'radial-gradient(ellipse 66% 56% at 50% 52%, rgba(0, 0, 0, 0.95) 0%, rgba(0, 0, 0, 0.48) 46%, transparent 78%)',
        WebkitMaskImage:
          'radial-gradient(ellipse 66% 56% at 50% 52%, rgba(0, 0, 0, 0.95) 0%, rgba(0, 0, 0, 0.48) 46%, transparent 78%)',
      }}
    >
      <svg className="h-full w-full text-[#A5A0FF] opacity-[0.19] dark:opacity-[0.23]">
        <defs>
          <pattern
            id="bwan-hero-benzene-lattice"
            width="56"
            height="96"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M28 0 L56 16 L56 48 L28 64 L0 48 L0 16 Z M28 64 L28 96"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.65"
            />
            <circle
              cx="28"
              cy="32"
              r="14"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.45"
              strokeDasharray="3 3"
              opacity="0.42"
            />
            <circle cx="28" cy="0" r="1.15" fill="currentColor" opacity="0.85" />
            <circle cx="56" cy="16" r="0.95" fill="#38BDF8" opacity="0.65" />
            <circle cx="0" cy="48" r="0.95" fill="#38BDF8" opacity="0.65" />
            <circle cx="28" cy="64" r="1.15" fill="currentColor" opacity="0.85" />
          </pattern>
        </defs>
        <rect
          width="100%"
          height="100%"
          fill="url(#bwan-hero-benzene-lattice)"
        />
      </svg>
    </div>
  </div>
);

const Benzene3DMolecule: React.FC = () => (
  <motion.svg
    viewBox="0 0 260 220"
    aria-hidden="true"
    animate={{ y: [0, -5, 0] }}
    transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}
    className="w-full max-w-[260px] h-auto select-none overflow-visible"
  >
    <defs>
      <radialGradient id="bwan-mol-aura" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#8B85FF" stopOpacity="0.42" />
        <stop offset="45%" stopColor="#6C63FF" stopOpacity="0.2" />
        <stop offset="75%" stopColor="#38BDF8" stopOpacity="0.09" />
        <stop offset="100%" stopColor="#070912" stopOpacity="0" />
      </radialGradient>

      <linearGradient id="bwan-bond-back" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.6" />
        <stop offset="100%" stopColor="#8B85FF" stopOpacity="0.88" />
      </linearGradient>

      <linearGradient id="bwan-bond-front" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#A5A0FF" stopOpacity="0.96" />
        <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.98" />
        <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.92" />
      </linearGradient>

      <linearGradient id="bwan-double-bond" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#A5A0FF" />
        <stop offset="100%" stopColor="#38BDF8" />
      </linearGradient>

      <radialGradient id="bwan-atom-front" cx="32%" cy="28%" r="70%">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="44%" stopColor="#BDB8FF" />
        <stop offset="100%" stopColor="#6C63FF" />
      </radialGradient>

      <radialGradient id="bwan-atom-sky" cx="32%" cy="28%" r="70%">
        <stop offset="0%" stopColor="#F0F9FF" />
        <stop offset="46%" stopColor="#7DD3FC" />
        <stop offset="100%" stopColor="#4F46E5" />
      </radialGradient>

      <radialGradient id="bwan-atom-back" cx="35%" cy="32%" r="68%">
        <stop offset="0%" stopColor="#EAE8FF" />
        <stop offset="52%" stopColor="#8B85FF" />
        <stop offset="100%" stopColor="#4338CA" />
      </radialGradient>

      <radialGradient id="bwan-node-halo" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#8B85FF" stopOpacity="0.68" />
        <stop offset="60%" stopColor="#38BDF8" stopOpacity="0.24" />
        <stop offset="100%" stopColor="#6C63FF" stopOpacity="0" />
      </radialGradient>

      <filter
        id="bwan-mol-glow"
        x="-35%"
        y="-35%"
        width="170%"
        height="170%"
      >
        <feGaussianBlur stdDeviation="2.8" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>

    {/* Ambient violet-blue molecular core aura */}
    <circle cx="130" cy="110" r="88" fill="url(#bwan-mol-aura)" />

    {/* 3D Orbital sweep ellipses */}
    <ellipse
      cx="130"
      cy="110"
      rx="102"
      ry="34"
      transform="rotate(-24 130 110)"
      fill="none"
      stroke="#38BDF8"
      strokeOpacity="0.22"
      strokeWidth="0.9"
    />
    <ellipse
      cx="130"
      cy="110"
      rx="92"
      ry="30"
      transform="rotate(26 130 110)"
      fill="none"
      stroke="#A5A0FF"
      strokeOpacity="0.3"
      strokeWidth="0.9"
      strokeDasharray="3.5 4.5"
    />

    {/* Radiating C-H & side-chain bonds */}
    <g strokeLinecap="round">
      <line
        x1="181.2"
        y1="92.1"
        x2="216"
        y2="75"
        stroke="url(#bwan-bond-back)"
        strokeWidth="1.3"
      />
      <line
        x1="216"
        y1="75"
        x2="235"
        y2="46"
        stroke="#38BDF8"
        strokeOpacity="0.68"
        strokeWidth="1.05"
      />
      <line
        x1="216"
        y1="75"
        x2="236"
        y2="103"
        stroke="#FFFFFF"
        strokeOpacity="0.45"
        strokeWidth="1.05"
      />
      <line
        x1="175.3"
        y1="135.9"
        x2="206"
        y2="157"
        stroke="#38BDF8"
        strokeOpacity="0.58"
        strokeWidth="1.2"
      />
      <line
        x1="124.1"
        y1="153.8"
        x2="120"
        y2="188"
        stroke="#FFFFFF"
        strokeOpacity="0.62"
        strokeWidth="1.2"
      />
      <line
        x1="78.8"
        y1="127.9"
        x2="45"
        y2="143"
        stroke="url(#bwan-bond-back)"
        strokeWidth="1.2"
      />
      <line
        x1="45"
        y1="143"
        x2="26"
        y2="120"
        stroke="#A5A0FF"
        strokeOpacity="0.62"
        strokeWidth="1"
      />
      <line
        x1="84.7"
        y1="84.1"
        x2="54"
        y2="62"
        stroke="#FFFFFF"
        strokeOpacity="0.4"
        strokeWidth="1.05"
      />
      <line
        x1="135.9"
        y1="66.2"
        x2="140"
        y2="31"
        stroke="#A5A0FF"
        strokeOpacity="0.6"
        strokeWidth="1.05"
      />
    </g>

    {/* Delocalized aromatic pi-ring */}
    <ellipse
      cx="130"
      cy="110"
      rx="32"
      ry="24"
      transform="rotate(-12 130 110)"
      fill="none"
      stroke="url(#bwan-double-bond)"
      strokeOpacity="0.72"
      strokeWidth="1.3"
      strokeDasharray="3.8 4"
      filter="url(#bwan-mol-glow)"
    />

    {/* Primary C-C ring bonds with 3D depth grading */}
    <g strokeLinecap="round">
      <line
        x1="84.7"
        y1="84.1"
        x2="135.9"
        y2="66.2"
        stroke="url(#bwan-bond-back)"
        strokeWidth="1.5"
      />
      <line
        x1="135.9"
        y1="66.2"
        x2="181.2"
        y2="92.1"
        stroke="url(#bwan-bond-back)"
        strokeWidth="1.55"
      />
      <line
        x1="78.8"
        y1="127.9"
        x2="84.7"
        y2="84.1"
        stroke="url(#bwan-bond-back)"
        strokeWidth="1.6"
      />
      <line
        x1="181.2"
        y1="92.1"
        x2="175.3"
        y2="135.9"
        stroke="url(#bwan-bond-front)"
        strokeWidth="1.75"
      />
      <line
        x1="175.3"
        y1="135.9"
        x2="124.1"
        y2="153.8"
        stroke="url(#bwan-bond-front)"
        strokeWidth="2.1"
      />
      <line
        x1="124.1"
        y1="153.8"
        x2="78.8"
        y2="127.9"
        stroke="url(#bwan-bond-front)"
        strokeWidth="2"
      />
    </g>

    {/* Conjugated alternating double bonds (glowing violet-sky) */}
    <g
      stroke="url(#bwan-double-bond)"
      strokeWidth="1.5"
      strokeLinecap="round"
      filter="url(#bwan-mol-glow)"
    >
      <line x1="171" y1="95.7" x2="166.2" y2="130.7" />
      <line x1="125.3" y1="145" x2="89" y2="124.3" />
      <line x1="93.8" y1="89.3" x2="134.7" y2="75" />
    </g>

    {/* Terminal Hydrogen / substituent nodes */}
    <g>
      <circle cx="216" cy="75" r="8.5" fill="url(#bwan-node-halo)" />
      <circle
        cx="216"
        cy="75"
        r="4"
        fill="url(#bwan-atom-sky)"
        stroke="#FFFFFF"
        strokeOpacity="0.7"
        strokeWidth="0.7"
      />
      <circle cx="235" cy="46" r="2.8" fill="#7DD3FC" />
      <circle cx="236" cy="103" r="2.5" fill="#FFFFFF" fillOpacity="0.86" />
      <circle cx="206" cy="157" r="3" fill="#7DD3FC" fillOpacity="0.92" />
      <circle cx="120" cy="188" r="3.2" fill="#FFFFFF" fillOpacity="0.95" />
      <circle cx="45" cy="143" r="3.6" fill="url(#bwan-atom-back)" />
      <circle cx="26" cy="120" r="2.5" fill="#A5A0FF" />
      <circle cx="54" cy="62" r="2.6" fill="#FFFFFF" fillOpacity="0.7" />
      <circle cx="140" cy="31" r="2.8" fill="#A5A0FF" />
    </g>

    {/* Back Carbon ring vertices */}
    <g>
      <circle cx="135.9" cy="66.2" r="10.5" fill="url(#bwan-node-halo)" />
      <circle cx="135.9" cy="66.2" r="4.8" fill="url(#bwan-atom-back)" />

      <circle cx="84.7" cy="84.1" r="10.5" fill="url(#bwan-node-halo)" />
      <circle cx="84.7" cy="84.1" r="4.8" fill="url(#bwan-atom-back)" />

      <circle cx="181.2" cy="92.1" r="11" fill="url(#bwan-node-halo)" />
      <circle cx="181.2" cy="92.1" r="5" fill="url(#bwan-atom-sky)" />
    </g>

    {/* Foreground Carbon ring vertices */}
    <g>
      <circle cx="78.8" cy="127.9" r="12" fill="url(#bwan-node-halo)" />
      <circle
        cx="78.8"
        cy="127.9"
        r="5.6"
        fill="url(#bwan-atom-front)"
        stroke="#FFFFFF"
        strokeOpacity="0.58"
        strokeWidth="0.65"
      />

      <circle cx="175.3" cy="135.9" r="12" fill="url(#bwan-node-halo)" />
      <circle
        cx="175.3"
        cy="135.9"
        r="5.8"
        fill="url(#bwan-atom-sky)"
        stroke="#FFFFFF"
        strokeOpacity="0.65"
        strokeWidth="0.65"
      />

      <circle cx="124.1" cy="153.8" r="13.5" fill="url(#bwan-node-halo)" />
      <circle
        cx="124.1"
        cy="153.8"
        r="6.4"
        fill="url(#bwan-atom-front)"
        stroke="#FFFFFF"
        strokeOpacity="0.78"
        strokeWidth="0.75"
      />
    </g>
  </motion.svg>
);

export const HeroSection: React.FC<HeroSectionProps> = ({
  onOpenJoinModal,
  onNavigate,
  totalProjectsCount,
  totalEventsCount,
  lang,
}) => {
  const [activeTab, setActiveTab] = useState<ShowcaseTabId>('projects');
  const prefersReducedMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const rawShowcaseProgress = useTransform(scrollY, [0, 340], [0, 1]);
  const smoothShowcaseProgress = useSpring(rawShowcaseProgress, {
    stiffness: 180,
    damping: 26,
    mass: 0.45,
  });
  const showcaseRotateX = useTransform(smoothShowcaseProgress, [0, 1], [15, 0]);
  const showcaseScale = useTransform(
    smoothShowcaseProgress,
    [0, 1],
    [0.91, 1.015]
  );
  const showcaseY = useTransform(smoothShowcaseProgress, [0, 1], [12, 0]);

  const tabs: Array<{
    id: ShowcaseTabId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    route: AppRoute;
    ctaLabel: string;
    heading: string;
    summary: string;
    cards: ShowcaseCardItem[];
  }> = [
    {
      id: 'projects',
      label: lang === 'vi' ? 'Dự án & Lab' : 'Projects & Lab',
      icon: FlaskConical,
      route: '/du-an',
      ctaLabel: lang === 'vi' ? 'Xem toàn bộ dự án' : 'View all projects',
      heading:
        lang === 'vi'
          ? 'Dự án & Hoạt động nổi bật'
          : 'Featured Projects & Lab Activities',
      summary:
        lang === 'vi'
          ? 'Từ phòng thí nghiệm thực tế đến các sản phẩm tương tác giúp việc học Hóa trở nên gần gũi và dễ hiểu.'
          : 'From hands-on school lab sessions to interactive projects that make chemistry intuitive and approachable.',
      cards:
        lang === 'vi'
          ? [
              {
                tag: 'Tương tác',
                title: 'Bạn là nguyên tố nào?',
                description:
                  'Trắc nghiệm tính cách gắn liền đặc trưng hóa học của từng nguyên tố.',
              },
              {
                tag: 'Thực hành',
                title: 'Chuỗi Lab Tour I – III',
                description:
                  'Trực tiếp thao tác dụng cụ và quan sát phản ứng tại phòng lab trường.',
              },
              {
                tag: 'Mô phỏng',
                title: '3D Molecular Studio',
                description:
                  'Quan sát hình học phân tử 3D để hiểu bản chất từng liên kết hóa học.',
              },
              {
                tag: 'Thường niên',
                title: 'Preorder Valentine',
                description:
                  'Chiến dịch gây quỹ học thuật qua bộ quà tặng mang dấu ấn Hóa học.',
              },
            ]
          : [
              {
                tag: 'Interactive',
                title: 'Which Element Are You?',
                description:
                  'Personality quiz rooted in real traits of periodic table elements.',
              },
              {
                tag: 'Hands-on',
                title: 'Lab Tours I – III',
                description:
                  'Guided hands-on sessions with glassware and live reactions at school.',
              },
              {
                tag: 'Visual',
                title: '3D Molecular Studio',
                description:
                  'Explore spatial molecular geometry to understand chemical bonding.',
              },
              {
                tag: 'Annual',
                title: 'Valentine Preorder',
                description:
                  'Annual student-led chemistry gift campaign supporting lab activities.',
              },
            ],
    },
    {
      id: 'structure',
      label: lang === 'vi' ? 'Cơ cấu Gen 6' : 'Gen 6 Team',
      icon: Atom,
      route: '/phan-ban',
      ctaLabel: lang === 'vi' ? 'Xem sơ đồ nhân sự' : 'View org structure',
      heading:
        lang === 'vi'
          ? 'Cơ cấu tổ chức Gen 6 (2026 – 2027)'
          : 'Gen 6 Organization (2026 – 2027)',
      summary:
        lang === 'vi'
          ? 'Vận hành bởi 2 Đồng Chủ nhiệm cùng 4 ban chuyên môn kế thừa 5 năm hoạt động của BWAN CLUB.'
          : 'Led by 2 Co-Presidents and 4 core divisions continuing five years of BWAN CLUB activities.',
      cards:
        lang === 'vi'
          ? [
              {
                tag: 'Chuyên môn',
                title: 'Ban Nội Dung',
                description:
                  'Biên soạn bài viết Hóa học, kịch bản Lab Tour và tài liệu học thuật.',
              },
              {
                tag: 'Sáng tạo',
                title: 'Ban Kỹ Thuật',
                description:
                  'Thiết kế nhận diện, ấn phẩm truyền thông và không gian số của CLB.',
              },
              {
                tag: 'Vận hành',
                title: 'Ban Hậu Cần',
                description:
                  'Chuẩn bị hóa chất, dụng cụ thí nghiệm và điều phối từng sự kiện.',
              },
              {
                tag: 'Kết nối',
                title: 'Ban Đối Ngoại',
                description:
                  'Kết nối cựu thành viên, nhà tài trợ và các CLB học sinh Đà Nẵng.',
              },
            ]
          : [
              {
                tag: 'Academic',
                title: 'Content Division',
                description:
                  'Authors chemistry articles, Lab Tour scripts, and study materials.',
              },
              {
                tag: 'Design & Tech',
                title: 'Technical Division',
                description:
                  'Builds visual identity, media assets, and club web experiences.',
              },
              {
                tag: 'Operations',
                title: 'Logistics Division',
                description:
                  'Prepares lab apparatus, reagents, and event-day coordination.',
              },
              {
                tag: 'Partnerships',
                title: 'External Relations',
                description:
                  'Connects alumni, sponsors, and fellow student clubs in Da Nang.',
              },
            ],
    },
    {
      id: 'events',
      label: lang === 'vi' ? 'Lộ trình Sự kiện' : 'Event Roadmap',
      icon: Calendar,
      route: '/su-kien',
      ctaLabel: lang === 'vi' ? 'Xem lịch chi tiết' : 'View full schedule',
      heading:
        lang === 'vi'
          ? 'Các mốc Sự kiện nổi bật Gen 6'
          : 'Key Gen 6 Event Milestones',
      summary:
        lang === 'vi'
          ? 'Lộ trình xuyên suốt từ 10/2026 đến 09/2027 với các mốc tuyển quân, workshop thực nghiệm và trại hè.'
          : 'A full-year calendar from Oct 2026 to Sep 2027 covering recruitment, workshops, and summer camp.',
      cards:
        lang === 'vi'
          ? [
              {
                tag: '10/2026',
                title: 'Club Fair & Tuyển quân',
                description:
                  'Đón học sinh khóa mới trải nghiệm thí nghiệm và mở đơn vào 4 ban.',
              },
              {
                tag: '12/2026',
                title: 'Workshop Hóa học mở',
                description:
                  'Thực hành trực quan và phân tích cơ chế phản ứng tại bàn thí nghiệm.',
              },
              {
                tag: '02/2027',
                title: 'Chuỗi “Gen 6 sẽ có gì?”',
                description:
                  'Triển khai dự án học thuật trọng điểm và Preorder thường niên.',
              },
              {
                tag: '07/2027',
                title: 'BWAN CAMP 2027',
                description:
                  'Trại hè gắn kết các thế hệ thành viên, tổng kết và chuyển giao.',
              },
            ]
          : [
              {
                tag: 'Oct 2026',
                title: 'Club Fair & Recruitment',
                description:
                  'Welcome new students with live demos and open 4-division recruitment.',
              },
              {
                tag: 'Dec 2026',
                title: 'Open Chemistry Workshop',
                description:
                  'Hands-on reaction sessions analyzing mechanisms at the lab bench.',
              },
              {
                tag: 'Feb 2027',
                title: '“What’s Next for Gen 6?”',
                description:
                  'Rollout of flagship academic projects alongside annual Preorder.',
              },
              {
                tag: 'Jul 2027',
                title: 'BWAN CAMP 2027',
                description:
                  'Summer retreat uniting generations to wrap up and pass the torch.',
              },
            ],
    },
    {
      id: 'donate',
      label: lang === 'vi' ? 'Quỹ Học thuật' : 'Academic Fund',
      icon: HeartHandshake,
      route: '/donate',
      ctaLabel: lang === 'vi' ? 'Mở cổng Quyên góp' : 'Open Academic Fund',
      heading:
        lang === 'vi'
          ? 'Quỹ Học thuật & Bảng Vinh danh'
          : 'Academic Fund & Honor Roll',
      summary:
        lang === 'vi'
          ? 'Nguồn quỹ minh bạch hỗ trợ hóa chất, dụng cụ thí nghiệm và duy trì các buổi Lab Tour miễn phí cho học sinh.'
          : 'Transparent student fund supporting lab reagents, glassware, and free Lab Tours for students.',
      cards:
        lang === 'vi'
          ? [
              {
                tag: 'Minh bạch',
                title: 'Tạo mã QR PayOS tự động',
                description:
                  'Khởi tạo giao dịch nhanh, tự động đối soát và cập nhật công khai.',
              },
              {
                tag: 'Thực nghiệm',
                title: 'Tiếp sức Lab Tour & Workshop',
                description:
                  '100% đóng góp dành cho hóa chất an toàn, dụng cụ và tài liệu mở.',
              },
              {
                tag: 'Vinh danh',
                title: 'Bảng Xếp hạng thời gian thực',
                description:
                  'Ghi nhận Quán Quân Vương Miện Vàng, Hạng Bạc, Đồng ngay lập tức.',
              },
              {
                tag: 'Cộng đồng',
                title: 'Đồng hành cùng Gen 6',
                description:
                  'Kết nối sự ủng hộ từ cựu học sinh, phụ huynh và người yêu Hóa.',
              },
            ]
          : [
              {
                tag: 'Transparent',
                title: 'Instant PayOS QR Checkout',
                description:
                  'Automatic QR generation with real-time verification and public logs.',
              },
              {
                tag: 'Lab Support',
                title: 'Funding Lab Tours & Workshops',
                description:
                  '100% of contributions fund safe reagents, glassware, and open guides.',
              },
              {
                tag: 'Recognition',
                title: 'Real-Time Honor Roll',
                description:
                  'Highlights Gold Crown, Silver, and Bronze supporters automatically.',
              },
              {
                tag: 'Community',
                title: 'Backing Gen 6 Students',
                description:
                  'Uniting alumni, parents, and chemistry lovers behind student science.',
              },
            ],
    },
  ];

  const currentTab = tabs.find((t) => t.id === activeTab) ?? tabs[0];

  return (
    <section
      id="gioi-thieu"
      className="relative overflow-hidden bg-transparent pt-20 pb-24 sm:pt-24 sm:pb-28 lg:pt-28 lg:pb-32 px-4 sm:px-6 lg:px-8 transition-colors duration-300"
    >
      <HeroBackdrop />

      <div className="relative z-10 max-w-6xl mx-auto text-center">
        {/* Compact Frosted Dark Glass Eyebrow Pill */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32 }}
          className="mb-7"
        >
          <span className="inline-flex items-center justify-center gap-2.5 px-4 py-1.5 rounded-full bg-white/[0.06] backdrop-blur-md border border-white/[0.13] text-[13px] sm:text-sm font-medium text-slate-200 shadow-[0_8px_28px_-8px_rgba(108,99,255,0.45),inset_0_1px_0_rgba(255,255,255,0.14)]">
            <span
              className="h-2 w-2 rounded-full bg-[#8B85FF] shadow-[0_0_10px_rgba(139,133,255,0.95)] shrink-0"
              aria-hidden="true"
            />
            <TextShimmer
              as="span"
              duration={3}
              spread={2.2}
              className="[--base-color:#c8c9e6] [--base-gradient-color:#ffffff] dark:[--base-color:#c8c9e6] dark:[--base-gradient-color:#ffffff]"
            >
              {lang === 'vi'
                ? 'CLB Hóa học THPT Chuyên Lê Quý Đôn Đà Nẵng · Gen 6'
                : 'Le Quy Don High School Da Nang Chemistry Club · Gen 6'}
            </TextShimmer>
          </span>
        </motion.div>

        {/* Crisp Be Vietnam Pro Display Headline */}
        <KineticHeading
          key={`hero-h1-${lang}`}
          as="h1"
          variant="hero"
          trigger="mount"
          surfaceTone="dark"
          interactiveHover
          className="font-display font-bold text-white text-5xl lg:text-6xl xl:text-[68px] tracking-[-0.035em] leading-[1.08] text-balance mx-auto max-w-5xl"
          segments={
            lang === 'vi'
              ? [
                  {
                    text: 'Học Hóa từ bản chất,',
                    block: true,
                    wordClassName: 'text-white',
                  },
                  {
                    text: 'làm thật tại phòng Lab.',
                    block: true,
                    lineClassName: 'mt-1',
                    gradient: true,
                    highlightBeam: true,
                  },
                ]
              : [
                  {
                    text: 'Chemistry from first principles,',
                    block: true,
                    wordClassName: 'text-white',
                  },
                  {
                    text: 'built live in the Lab.',
                    block: true,
                    lineClassName: 'mt-1',
                    gradient: true,
                    highlightBeam: true,
                  },
                ]
          }
        />

        {/* Concise Subtitle with Smooth TextLoop */}
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="mt-5 text-base lg:text-lg font-normal text-slate-300 max-w-2xl mx-auto leading-[1.65]"
        >
          {lang === 'vi' ? (
            <>
              Giữ trọn tinh thần “Learn Not Study” từ 2021 đến Gen 6 qua{' '}
              <TextLoop
                key="hero-loop-vi"
                interval={2.8}
                transition={HERO_TEXT_LOOP_TRANSITION}
                variants={HERO_TEXT_LOOP_VARIANTS}
                className="font-medium text-indigo-200"
              >
                <span>chuỗi Lab Tour mở.</span>
                <span>phòng Lab ảo 3D.</span>
                <span>dự án học thuật.</span>
                <span>thực nghiệm thực tế.</span>
              </TextLoop>
            </>
          ) : (
            <>
              Living by “Learn Not Study” from 2021 to Gen 6 through{' '}
              <TextLoop
                key="hero-loop-en"
                interval={2.8}
                transition={HERO_TEXT_LOOP_TRANSITION}
                variants={HERO_TEXT_LOOP_VARIANTS}
                className="font-medium text-indigo-200"
              >
                <span>open Lab Tours.</span>
                <span>3D virtual labs.</span>
                <span>academic projects.</span>
                <span>real experiments.</span>
              </TextLoop>
            </>
          )}
        </motion.p>

        {/* Exactly 2 Clear CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
          className="mt-8 sm:mt-9 flex flex-wrap items-center justify-center gap-3.5"
        >
          <div className="relative inline-flex group">
            <GlowEffect
              colors={['#6366F1', '#8B5CF6', '#38BDF8', '#A855F7']}
              mode="colorShift"
              blur="soft"
              duration={6}
              scale={0.95}
              className="rounded-full opacity-70 group-hover:opacity-100 transition-opacity duration-300"
            />
            <a
              href="/du-an"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/du-an');
              }}
              className="relative inline-flex items-center gap-2 rounded-full bg-zinc-950/95 px-6 py-2.5 text-sm font-medium text-zinc-50 border border-white/15 hover:bg-zinc-900 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>
                {lang === 'vi' ? 'Khám phá Dự án' : 'Explore Projects'}
              </span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </a>
          </div>

          <motion.button
            type="button"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onOpenJoinModal('BWAN CLUB Gen 6')}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-white/[0.04] hover:bg-white/[0.09] backdrop-blur-md text-white border border-white/15 hover:border-white/25 shadow-[0_10px_28px_-12px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.1)] font-medium text-sm transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>
              {lang === 'vi' ? 'Đăng ký Tuyển quân Gen 6' : 'Apply for Gen 6'}
            </span>
          </motion.button>
        </motion.div>

        {/* Showcase Section: Single Glass Pill Tabs + 3D Perspective Stage */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.48, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="mt-12 sm:mt-14"
        >
          {/* Single Frosted Glass Pill Tab Switcher Row */}
          <div
            role="tablist"
            aria-label={
              lang === 'vi'
                ? 'Danh mục giới thiệu BWAN CLUB'
                : 'BWAN CLUB showcase tabs'
            }
            className="inline-flex flex-wrap sm:flex-nowrap items-center justify-center gap-1 p-1.5 rounded-2xl sm:rounded-full bg-[#0B0D17]/80 backdrop-blur-xl border border-white/15 shadow-[0_14px_38px_-10px_rgba(0,0,0,0.7),0_0_32px_-8px_rgba(108,99,255,0.38),inset_0_1px_0_rgba(255,255,255,0.12)]"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  id={`hero-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls="hero-showcase-panel"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl sm:rounded-full text-sm font-semibold transition-all duration-200 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8B85FF] ${
                    isActive
                      ? 'bg-indigo-500/25 border border-indigo-400/40 text-white'
                      : 'border border-transparent text-slate-300 hover:text-white hover:bg-white/[0.08]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Scroll-Driven 3D Perspective Stage: Tilted back at top -> Flattens & Scales Up as you scroll down */}
          <div className="relative mt-7 sm:mt-8">
            {/* Luminous violet-sky horizon reflection hugging top bezel */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-5 inset-x-10 sm:inset-x-24 h-16 rounded-full bg-gradient-to-r from-[#6C63FF]/0 via-[#8B85FF]/45 dark:via-[#C4B5FD]/70 to-[#38BDF8]/0 blur-2xl"
            />

            {/* 3D Scroll-Responsive Dark Luxury Showcase Frame (#0B0D17) */}
            <motion.div
              id="hero-showcase-panel"
              role="tabpanel"
              aria-labelledby={`hero-tab-${activeTab}`}
              style={
                prefersReducedMotion
                  ? undefined
                  : {
                      transformPerspective: 1200,
                      rotateX: showcaseRotateX,
                      scale: showcaseScale,
                      y: showcaseY,
                      transformOrigin: '50% 24%',
                    }
              }
              className="relative overflow-hidden rounded-[28px] sm:rounded-[32px] bg-[#0B0D17] dark:bg-[#0D0F1C] border border-white/15 dark:border-[#8B85FF]/35 hover:border-[#A5A0FF]/40 dark:hover:border-[#C4B5FD]/50 shadow-[0_32px_80px_-16px_rgba(11,13,23,0.48),0_18px_50px_-14px_rgba(108,99,255,0.34),inset_0_1px_0_rgba(255,255,255,0.16)] dark:shadow-[0_40px_96px_-14px_rgba(0,0,0,0.92),0_0_64px_-12px_rgba(124,115,255,0.44),inset_0_1px_0_rgba(196,181,253,0.28)] p-6 sm:p-8 lg:p-9 text-left text-white will-change-transform transition-colors duration-300"
            >
              {/* Crisp top-edge horizon rim highlight */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#A5A0FF]/70 dark:via-[#C4B5FD]/95 to-transparent"
              />
              {/* Subtle internal ambient violet-blue depth wash */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 w-[78%] h-52 rounded-full bg-gradient-to-r from-[#6C63FF]/18 via-[#8B85FF]/14 to-[#38BDF8]/12 blur-3xl"
              />

              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="relative z-10"
              >
                {/* Showcase Header */}
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-white/[0.1]">
                  <div className="max-w-2xl">
                    <TextEffect
                      key={`showcase-heading-${activeTab}-${lang}`}
                      as="h2"
                      per="line"
                      variants={HEADING_LINE_VARIANTS}
                      segmentWrapperClassName="overflow-hidden block py-0.5 -my-0.5"
                      viewport={{ once: true, amount: 0.3 }}
                      className="font-display text-xl sm:text-2xl font-bold text-white tracking-[-0.02em]"
                    >
                      {currentTab.heading}
                    </TextEffect>
                    <p className="mt-1.5 text-sm sm:text-[15px] text-slate-300/90 leading-relaxed">
                      {currentTab.summary}
                    </p>
                  </div>

                  <a
                    href={currentTab.route}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(currentTab.route);
                    }}
                    className="group inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#6C63FF]/15 hover:bg-[#6C63FF]/28 border border-[#8B85FF]/30 hover:border-[#A5A0FF]/50 text-sm font-semibold text-[#C4BFFF] hover:text-white transition-all whitespace-nowrap shrink-0 self-start sm:self-end"
                  >
                    <span>{currentTab.ctaLabel}</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </a>
                </div>

                {/* 2-Column Content Grid: 4 Dark Glass Cards Left + Glowing 3D Visual Stage Right */}
                <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-stretch">
                  {/* Left: 2x2 Clean Dark Glass Cards */}
                  <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">
                    {currentTab.cards.map((card) => (
                      <div
                        key={card.title}
                        className="group relative overflow-hidden rounded-2xl p-5 flex flex-col h-full bg-white/[0.035] dark:bg-[#11131F]/85 hover:bg-white/[0.065] dark:hover:bg-[#171A2B] backdrop-blur-md border border-white/[0.09] dark:border-[#8B85FF]/20 hover:border-[#8B85FF]/45 dark:hover:border-[#9A94FF]/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.09)] hover:shadow-[0_14px_32px_-12px_rgba(108,99,255,0.38),inset_0_1px_0_rgba(255,255,255,0.12)] transition-all duration-200"
                      >
                        <Spotlight
                          size={180}
                          className="from-indigo-400/20 via-violet-400/10 to-transparent blur-2xl"
                        />
                        <div className="relative z-10 flex flex-col h-full">
                          <span className="inline-flex self-start items-center px-2.5 py-0.5 rounded-md bg-[#6C63FF]/18 border border-[#8B85FF]/25 text-[13px] font-semibold text-[#BDB8FF]">
                            {card.tag}
                          </span>
                          <h3 className="mt-3 font-display text-[16px] font-bold text-white leading-snug tracking-[-0.01em]">
                            {card.title}
                          </h3>
                          <p className="mt-2 text-[14px] text-slate-300/85 leading-[1.58]">
                            {card.description}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Right: Luminous Deep Glass Stage */}
                  <div className="lg:col-span-5 relative overflow-hidden rounded-2xl bg-[#070912]/90 border border-white/[0.11] shadow-[inset_0_1px_0_rgba(255,255,255,0.09)] p-5 sm:p-6 flex flex-col justify-between min-h-[340px] text-white">
                    {/* Soft Purple & Sky Ambient Glows */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-24 -right-20 h-60 w-60 rounded-full bg-[#6C63FF]/28 blur-3xl"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-24 -left-20 h-56 w-56 rounded-full bg-[#38BDF8]/14 blur-3xl"
                    />

                    {activeTab === 'projects' && (
                      <div className="relative z-10 flex flex-col justify-between h-full gap-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#B4AEFF]">
                            {lang === 'vi'
                              ? 'Mô phỏng · Ấn phẩm & Lab'
                              : 'Preview · Projects & Lab'}
                          </span>
                          <span className="chem-formula text-[13px] font-medium text-sky-200/80">
                            C₆H₆ · Gen 6
                          </span>
                        </div>

                        {/* Centerpiece: Luminous Purple-Blue 3D Benzene SVG */}
                        <div className="my-auto flex flex-col items-center justify-center py-1">
                          <Benzene3DMolecule />
                          <p className="mt-1 text-[13px] text-slate-300/85 text-center leading-relaxed max-w-[280px]">
                            {lang === 'vi'
                              ? 'Cấu trúc vòng thơm Benzene 3D — nền tảng trực quan hóa liên kết tại BWAN.'
                              : '3D aromatic Benzene structure — visualizing chemical bonding at BWAN.'}
                          </p>
                        </div>

                        {/* Bottom Real Metrics Strip */}
                        <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/[0.1]">
                          <div>
                            <p className="text-[13px] text-slate-400">
                              {lang === 'vi' ? 'Danh mục hiện có' : 'Active catalog'}
                            </p>
                            <p
                              data-testid="hero-projects-count"
                              className="mt-0.5 font-display text-[15px] font-bold text-white tabular-nums"
                            >
                              {totalProjectsCount}{' '}
                              {lang === 'vi' ? 'dự án' : 'projects'}
                            </p>
                          </div>
                          <div className="border-l border-white/[0.1] pl-4">
                            <p className="text-[13px] text-slate-400">
                              {lang === 'vi' ? 'Tinh thần CLB' : 'Club motto'}
                            </p>
                            <p className="mt-0.5 font-display text-[15px] font-bold text-[#B4AEFF]">
                              Learn Not Study
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {activeTab === 'structure' && (
                      <div className="relative z-10 flex flex-col justify-between h-full gap-5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#B4AEFF]">
                            {lang === 'vi'
                              ? 'Sơ đồ vận hành Gen 6'
                              : 'Gen 6 Structure Preview'}
                          </span>
                          <span className="chem-formula text-[13px] font-medium text-sky-200/80 tabular-nums">
                            2021 – 2027
                          </span>
                        </div>

                        {/* Molecular Hub-and-Spoke Hierarchy */}
                        <div className="my-auto flex flex-col items-center">
                          <div className="text-center">
                            <span className="text-[13px] font-medium uppercase tracking-[0.1em] text-[#A5A0FF]">
                              {lang === 'vi' ? 'Ban Điều hành' : 'Executive Board'}
                            </span>
                            <p className="mt-1 font-display text-2xl font-bold tracking-tight text-white">
                              {lang === 'vi'
                                ? '2 Đồng Chủ nhiệm'
                                : '2 Co-Presidents'}
                            </p>
                          </div>

                          {/* Precision Connector Bonds */}
                          <svg
                            viewBox="0 0 260 44"
                            aria-hidden="true"
                            className="w-full max-w-[260px] h-11 my-1.5 overflow-visible"
                          >
                            <line
                              x1="130"
                              y1="2"
                              x2="130"
                              y2="18"
                              stroke="#A5A0FF"
                              strokeWidth="1.5"
                            />
                            <line
                              x1="32"
                              y1="18"
                              x2="228"
                              y2="18"
                              stroke="rgba(165,160,255,0.4)"
                              strokeWidth="1.2"
                            />
                            {[32, 97, 163, 228].map((x) => (
                              <g key={x}>
                                <line
                                  x1={x}
                                  y1="18"
                                  x2={x}
                                  y2="38"
                                  stroke="#8B85FF"
                                  strokeOpacity="0.85"
                                  strokeWidth="1.3"
                                />
                                <circle cx={x} cy="38" r="3.2" fill="#7DD3FC" />
                              </g>
                            ))}
                            <circle cx="130" cy="18" r="3.8" fill="#FFFFFF" />
                          </svg>

                          <div className="w-full grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-x-4 gap-y-2.5 pt-1">
                            {(lang === 'vi'
                              ? [
                                  { code: '01', name: 'Nội Dung' },
                                  { code: '02', name: 'Kỹ Thuật' },
                                  { code: '03', name: 'Hậu Cần' },
                                  { code: '04', name: 'Đối Ngoại' },
                                ]
                              : [
                                  { code: '01', name: 'Content' },
                                  { code: '02', name: 'Technical' },
                                  { code: '03', name: 'Logistics' },
                                  { code: '04', name: 'External' },
                                ]
                            ).map((dept) => (
                              <div
                                key={dept.code}
                                className="flex items-center gap-2.5 py-2 border-b border-white/[0.1]"
                              >
                                <span className="chem-formula text-[13px] font-semibold text-[#A5A0FF]">
                                  {dept.code}
                                </span>
                                <span className="text-sm font-semibold text-white/95">
                                  {dept.name}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <p className="pt-4 border-t border-white/[0.1] text-[13px] text-slate-300/85 leading-relaxed">
                          {lang === 'vi'
                            ? 'Mỗi ban giữ một mắt xích độc lập nhưng phối hợp chặt chẽ xuyên suốt nhiệm kỳ.'
                            : 'Each division operates independently while collaborating closely across the entire term.'}
                        </p>
                      </div>
                    )}

                    {activeTab === 'events' && (
                      <div className="relative z-10 flex flex-col justify-between h-full gap-5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#B4AEFF]">
                            {lang === 'vi'
                              ? 'Lịch trình năm học'
                              : 'Academic Year Timeline'}
                          </span>
                          <span className="chem-formula text-[13px] font-medium text-sky-200/80 tabular-nums">
                            10/2026 – 09/2027
                          </span>
                        </div>

                        {/* Connected Timeline */}
                        <div className="relative my-auto pl-5 space-y-4">
                          <div
                            aria-hidden="true"
                            className="absolute left-[5px] top-2 bottom-2 w-px bg-gradient-to-b from-[#A5A0FF] via-[#6C63FF]/60 to-[#38BDF8]/30"
                          />
                          {(lang === 'vi'
                            ? [
                                {
                                  time: 'T10/26',
                                  name: 'Club Fair & Tuyển quân Gen 6',
                                },
                                {
                                  time: 'T12/26',
                                  name: 'Lab Tour & Workshop Thực hành',
                                },
                                {
                                  time: 'T02/27',
                                  name: 'Dự án Học thuật & Preorder',
                                },
                                {
                                  time: 'T07/27',
                                  name: 'BWAN CAMP 2027 & Tổng kết',
                                },
                              ]
                            : [
                                {
                                  time: 'Oct 26',
                                  name: 'Club Fair & Gen 6 Recruitment',
                                },
                                {
                                  time: 'Dec 26',
                                  name: 'Lab Tours & Hands-on Workshop',
                                },
                                {
                                  time: 'Feb 27',
                                  name: 'Academic Projects & Preorder',
                                },
                                {
                                  time: 'Jul 27',
                                  name: 'BWAN CAMP 2027 & Handover',
                                },
                              ]
                          ).map((milestone) => (
                            <div
                              key={milestone.time}
                              className="relative flex items-center gap-3 text-sm"
                            >
                              <span
                                aria-hidden="true"
                                className="absolute -left-5 h-2.5 w-2.5 rounded-full bg-[#A5A0FF] ring-4 ring-[#6C63FF]/25"
                              />
                              <span className="chem-formula shrink-0 w-16 text-[13px] font-semibold text-[#B4AEFF] tabular-nums">
                                {milestone.time}
                              </span>
                              <span className="font-medium text-white/95">
                                {milestone.name}
                              </span>
                            </div>
                          ))}
                        </div>

                        <p className="pt-4 border-t border-white/[0.1] text-[13px] text-slate-300/85 tabular-nums leading-relaxed">
                          {lang === 'vi'
                            ? `Tổng cộng ${totalEventsCount} chuỗi sự kiện xuyên suốt 12 tháng nhiệm kỳ Gen 6.`
                            : `A total of ${totalEventsCount} event series across the 12-month Gen 6 term.`}
                        </p>
                      </div>
                    )}

                    {activeTab === 'donate' && (
                      <div className="relative z-10 flex flex-col justify-between h-full gap-5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#B4AEFF]">
                            {lang === 'vi'
                              ? 'Bảng Vinh danh Top Donate'
                              : 'Top Donors Honor Roll'}
                          </span>
                          <Crown className="w-4 h-4 text-[#B4AEFF]" />
                        </div>

                        {/* Honor Roll Tier List */}
                        <div className="my-auto divide-y divide-white/[0.1]">
                          {(lang === 'vi'
                            ? [
                                {
                                  rank: '01',
                                  badge: 'Hạng 1',
                                  label: 'Quán Quân Vương Miện Vàng',
                                  dot: 'bg-amber-300 shadow-[0_0_10px_rgba(252,211,77,0.8)]',
                                },
                                {
                                  rank: '02',
                                  badge: 'Hạng 2',
                                  label: 'Danh hiệu Hạng Bạc',
                                  dot: 'bg-slate-200 shadow-[0_0_8px_rgba(226,232,240,0.55)]',
                                },
                                {
                                  rank: '03',
                                  badge: 'Hạng 3',
                                  label: 'Danh hiệu Hạng Đồng',
                                  dot: 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.55)]',
                                },
                              ]
                            : [
                                {
                                  rank: '01',
                                  badge: 'Rank 1',
                                  label: 'Gold Crown Champion',
                                  dot: 'bg-amber-300 shadow-[0_0_10px_rgba(252,211,77,0.8)]',
                                },
                                {
                                  rank: '02',
                                  badge: 'Rank 2',
                                  label: 'Silver Supporter Tier',
                                  dot: 'bg-slate-200 shadow-[0_0_8px_rgba(226,232,240,0.55)]',
                                },
                                {
                                  rank: '03',
                                  badge: 'Rank 3',
                                  label: 'Bronze Supporter Tier',
                                  dot: 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.55)]',
                                },
                              ]
                          ).map((tier) => (
                            <div
                              key={tier.rank}
                              className="flex items-center justify-between gap-3 py-3.5 text-sm"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span
                                  aria-hidden="true"
                                  className={`h-2.5 w-2.5 rounded-full shrink-0 ${tier.dot}`}
                                />
                                <span className="font-semibold text-white/95 truncate">
                                  {tier.label}
                                </span>
                              </div>
                              <span className="chem-formula text-[13px] font-semibold text-[#B4AEFF] tabular-nums shrink-0">
                                {tier.badge}
                              </span>
                            </div>
                          ))}
                        </div>

                        <p className="pt-4 border-t border-white/[0.1] text-[13px] text-slate-300/85 leading-relaxed">
                          {lang === 'vi'
                            ? 'Hỗ trợ tạo mã QR PayOS tự động và cập nhật bảng xếp hạng minh bạch theo thời gian thực.'
                            : 'Supports instant PayOS QR generation with real-time transparent leaderboard updates.'}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

interface PageBannerHeaderProps {
  kicker: string;
  titlePrefix: string;
  titleHighlight: string;
  subtitle: string;
  lang: AppLanguage;
  onNavigate: (route: AppRoute) => void;
}

/**
 * Dedicated BWAN CLUB Hero Banner shown at the top of each route (/phan-ban, /du-an, /su-kien, /quyen-gop)
 * keeping typography, surface tokens, and the #6C63FF accent consistent across Light & Dark modes.
 */
export const PageBannerHeader: React.FC<PageBannerHeaderProps> = ({
  kicker,
  titlePrefix,
  titleHighlight,
  subtitle,
  lang,
  onNavigate,
}) => {
  return (
    <section className="google-one-chem-hero pt-12 pb-14 sm:pt-16 sm:pb-18 px-4 sm:px-6 lg:px-8 transition-colors duration-300">
      <div className="max-w-4xl mx-auto text-center">
        {/* Kicker Pill */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="mb-5"
        >
          <span className="inline-flex items-center justify-center gap-2 px-4 py-1.5 rounded-full bg-[var(--surface-card)] border border-[var(--brand-primary-border)] text-sm font-medium text-[var(--text-brand)] shadow-2xs">
            <span
              className="h-2 w-2 rounded-full bg-[#6C63FF] dark:bg-[#9A94FF] shrink-0"
              aria-hidden="true"
            />
            <span>{kicker}</span>
          </span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, delay: 0.05 }}
          className="font-display font-bold text-[var(--text-primary)] tracking-[-0.03em] text-balance mx-auto max-w-4xl text-3xl sm:text-5xl lg:text-[50px] leading-[1.16]"
        >
          {titlePrefix}{' '}
          <span className="bg-gradient-to-r from-[#6C63FF] to-[#4F46E5] dark:from-[#9A94FF] dark:to-[#7C73FF] bg-clip-text text-transparent py-0.5">
            {titleHighlight}
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, delay: 0.09 }}
          className="mt-5 text-base sm:text-[17px] text-[var(--text-secondary)] max-w-2xl mx-auto leading-[1.68]"
        >
          {subtitle}
        </motion.p>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.38, delay: 0.13 }}
          className="mt-6 flex items-center justify-center"
        >
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="text-sm font-semibold text-[var(--text-brand)] hover:underline"
          >
            {lang === 'vi'
              ? '← Về trang Tổng quan BWAN CLUB'
              : '← Back to BWAN CLUB Overview'}
          </a>
        </motion.div>
      </div>
    </section>
  );
};
