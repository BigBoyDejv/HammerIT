"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { createClient } from "@/utils/supabase/client";
import {
  AppleLogo,
  ArrowLeftIcon,
  EyeIcon,
  EyeOffIcon,
  GoogleLogo,
  MajstrujMark,
  HandymanIcon,
  HomeIcon,
} from "./Icons";

export type AuthMode = "login" | "register";
export type UserRole = "homeowner" | "craftsman";

type AuthFlowProps = {
  initialMode: AuthMode;
  initialRole?: UserRole;
  initialCraft?: string;
  initialNext?: string;
  initialError?: string;
};

type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
};

type PhysicsState = {
  modePos: number;
  modeVel: number;
  rolePos: number;
  roleVel: number;
  shearPos: number;
  shearVel: number;
  targetMode: number;
  targetRole: number;
  ptrX: number;
  ptrY: number;
  targetPtrX: number;
  targetPtrY: number;
  sparks: Spark[];
  ambientAcc: number;
};

// Overscanned diagonal bands (right edge x=490, top edge y=-40) extending seamlessly behind the 64px slanted cut
const BAND_LOGIN = [
  [155, -40, 490, -40, 490, 295, 315, 385, 130, 200], // charcoal
  [215, -40, 490, -40, 490, 240, 325, 330, 195, 185], // deep-copper
  [268, -40, 490, -40, 490, 195, 338, 285, 250, 165], // warm-bronze
  [330, -40, 490, -40, 490, 135, 390, 195, 315, 115], // craft-amber
] as const;

const BAND_REGISTER = [
  [10, -40, 490, -40, 490, 225, 195, 335, -10, 155], // charcoal
  [85, -40, 490, -40, 490, 190, 235, 285, 65, 138], // deep-copper
  [150, -40, 490, -40, 490, 160, 272, 245, 135, 120], // warm-bronze
  [232, -40, 490, -40, 490, 118, 340, 185, 220, 88], // craft-amber
] as const;

const SPARK_COLORS = ["#FFFFFF", "#FEF3C7", "#FCD34D", "#F59E0B", "#D97706"];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function computeBandPoints(
  from: readonly number[],
  to: readonly number[],
  modeP: number,
  roleP: number,
  shiftX: number,
  shiftY: number,
  offsetX: number,
  offsetY: number,
): string {
  const out: string[] = [];
  for (let i = 0; i < from.length; i += 2) {
    const baseX = lerp(from[i], to[i], modeP);
    const baseY = lerp(from[i + 1], to[i + 1], modeP);
    // Keep overscanned top/right anchors pinned firmly off-canvas
    const x = baseX >= 480 ? 490 : baseX + shiftX * roleP + offsetX;
    const y = baseY <= -30 ? -40 : baseY + shiftY * roleP + offsetY;
    out.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return out.join(" ");
}

function computeCutY(modeP: number): { yLeft: number; yRight: number } {
  return {
    yLeft: lerp(58, 8, modeP),
    yRight: lerp(8, 58, modeP),
  };
}

function computeVCutX(modeP: number): { xTop: number; xBot: number } {
  return {
    xTop: lerp(58, 8, modeP),
    xBot: lerp(8, 58, modeP),
  };
}

const DESKTOP_HIGHLIGHTS: Record<UserRole, string[]> = {
  homeowner: [
    "Popíšte prácu za menej než dve minúty",
    "Porovnajte ceny a termíny overených majstrov",
    "Sledujte priebeh zákazky a hodnotenia na jednom mieste",
  ],
  craftsman: [
    "Prijímajte konkrétne dopyty priamo z vášho okresu",
    "Priamy kontakt s klientom bez sprostredkovateľských prirážok",
    "Budujte si overené referencie po každej dokončenej práci",
  ],
};

const ROLE_HINTS: Record<UserRole, { login: string; register: string }> = {
  homeowner: {
    login: "Hľadáte overeného majstra pre váš projekt.",
    register: "Zadávajte dopyty a porovnávajte ponuky remeselníkov.",
  },
  craftsman: {
    login: "Spravujte dopyty a zákazky v teréne.",
    register: "Získavajte nové zákazky vo vašom okolí.",
  },
};

const CRAFT_LABELS: Record<string, string> = {
  elektrikar: "Elektrikár",
  vodar: "Vodár",
  stolar: "Stolár",
  maliar: "Maliar",
  murar: "Murár",
  strechar: "Strechár",
};

function ReplayIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("w-4 h-4 shrink-0", className)}
      aria-hidden="true"
    >
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  );
}

export default function AuthFlow({
  initialMode,
  initialRole = "homeowner",
  initialCraft,
  initialNext,
  initialError,
}: AuthFlowProps) {
  const router = useRouter();
  const safeNextPath =
    initialNext && initialNext.startsWith("/") && !initialNext.startsWith("//")
      ? initialNext
      : "/dashboard";
  const [phase, setPhase] = useState<"splash" | "ready">("splash");
  const [splashKey, setSplashKey] = useState(0);
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [role, setRole] = useState<UserRole>(initialRole);
  const [rolePulseKey, setRolePulseKey] = useState(0);
  const [sheenKey, setSheenKey] = useState(0);
  const [roleDirection, setRoleDirection] = useState<"right" | "left">("right");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    initialError === "confirm"
      ? "Odkaz na potvrdenie vypršal alebo je neplatný. Skúste to prosím znova."
      : null,
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const sparkCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const band1Ref = useRef<SVGPolygonElement | null>(null);
  const band2Ref = useRef<SVGPolygonElement | null>(null);
  const band3Ref = useRef<SVGPolygonElement | null>(null);
  const band4Ref = useRef<SVGPolygonElement | null>(null);
  const shearRef = useRef<SVGPolygonElement | null>(null);
  const cutRef = useRef<SVGPolygonElement | null>(null);
  const edgeLineRef = useRef<SVGPolylineElement | null>(null);
  const pulseLineRef = useRef<SVGPolylineElement | null>(null);
  const vShearRef = useRef<SVGPolygonElement | null>(null);
  const vCutRef = useRef<SVGPolygonElement | null>(null);
  const vEdgeLineRef = useRef<SVGPolylineElement | null>(null);
  const vPulseLineRef = useRef<SVGPolylineElement | null>(null);

  const physicsRef = useRef<PhysicsState>({
    modePos: initialMode === "register" ? 1 : 0,
    modeVel: 0,
    rolePos: initialRole === "craftsman" ? 1 : 0,
    roleVel: 0,
    shearPos: initialMode === "register" ? 1 : 0,
    shearVel: 0,
    targetMode: initialMode === "register" ? 1 : 0,
    targetRole: initialRole === "craftsman" ? 1 : 0,
    ptrX: 0,
    ptrY: 0,
    targetPtrX: 0,
    targetPtrY: 0,
    sparks: [],
    ambientAcc: 0,
  });

  const isSplash = phase === "splash";
  const isReady = phase === "ready";
  const isRegister = mode === "register";
  const craftLabel = initialCraft ? CRAFT_LABELS[initialCraft] : undefined;

  function spawnSparkBurst(
    kind: "splash" | "seam" | "role-right" | "role-left",
  ) {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const canvas = sparkCanvasRef.current;
    const width = canvas?.clientWidth || 430;
    const height = canvas?.clientHeight || 720;
    const p = physicsRef.current;
    const isDesktop =
      typeof window !== "undefined" && window.innerWidth >= 768;

    const pushSpark = (spark: Spark) => {
      if (p.sparks.length < 90) {
        p.sparks.push(spark);
      }
    };

    if (kind === "splash") {
      const cx = width * 0.5;
      const cy = height * 0.5;
      for (let i = 0; i < 24; i++) {
        const angle = (Math.PI * 2 * i) / 24 + (Math.random() - 0.5) * 0.35;
        const speed = 120 + Math.random() * 240;
        pushSpark({
          x: cx + (Math.random() - 0.5) * 16,
          y: cy + (Math.random() - 0.5) * 10,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 65,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.4,
          size: 1.6 + Math.random() * 2.2,
          color: SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)],
          gravity: 420,
        });
      }
      return;
    }

    if (isDesktop) {
      const leftRatio = width >= 1280 ? 0.52 : width >= 1024 ? 0.5 : 0.46;
      const seamBaseX = width * leftRatio - 64;
      const { xTop, xBot } = computeVCutX(p.modePos);

      if (kind === "seam") {
        for (let i = 0; i < 28; i++) {
          const t = i / 27;
          const sx = seamBaseX + lerp(xTop, xBot, t);
          const sy = t * height;
          pushSpark({
            x: sx,
            y: sy,
            vx: -(90 + Math.random() * 210),
            vy: (Math.random() - 0.5) * 180,
            life: 0,
            maxLife: 0.44 + Math.random() * 0.46,
            size: 1.5 + Math.random() * 2,
            color: SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)],
            gravity: 340,
          });
        }
        return;
      }

      const dir = kind === "role-right" ? 1 : -1;
      for (let i = 0; i < 18; i++) {
        const t =
          kind === "role-right"
            ? Math.random() * 0.6
            : 0.4 + Math.random() * 0.6;
        const sx = seamBaseX + lerp(xTop, xBot, t);
        const sy = t * height;
        pushSpark({
          x: sx,
          y: sy,
          vx: -(80 + Math.random() * 190),
          vy: dir * (130 + Math.random() * 220),
          life: 0,
          maxLife: 0.38 + Math.random() * 0.36,
          size: 1.4 + Math.random() * 2,
          color: SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)],
          gravity: 320,
        });
      }
      return;
    }

    const headerBaseY = p.targetMode === 1 ? 214 : 284;
    const { yLeft, yRight } = computeCutY(p.modePos);

    if (kind === "seam") {
      for (let i = 0; i < 24; i++) {
        const t = i / 23;
        const sx = t * width;
        const sy = headerBaseY + lerp(yLeft, yRight, t);
        pushSpark({
          x: sx,
          y: sy,
          vx: (Math.random() - 0.5) * 180,
          vy: -(90 + Math.random() * 190),
          life: 0,
          maxLife: 0.42 + Math.random() * 0.45,
          size: 1.4 + Math.random() * 2,
          color: SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)],
          gravity: 460,
        });
      }
      return;
    }

    const dir = kind === "role-right" ? 1 : -1;
    for (let i = 0; i < 16; i++) {
      const t = kind === "role-right" ? Math.random() * 0.55 : 0.45 + Math.random() * 0.55;
      const sx = t * width;
      const sy = headerBaseY + lerp(yLeft, yRight, t);
      pushSpark({
        x: sx,
        y: sy,
        vx: dir * (140 + Math.random() * 240),
        vy: -(50 + Math.random() * 150),
        life: 0,
        maxLife: 0.36 + Math.random() * 0.34,
        size: 1.4 + Math.random() * 1.9,
        color: SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)],
        gravity: 390,
      });
    }
  }

  // Sync target states into physics ref
  useEffect(() => {
    physicsRef.current.targetMode = mode === "register" ? 1 : 0;
  }, [mode]);

  useEffect(() => {
    physicsRef.current.targetRole = role === "craftsman" ? 1 : 0;
  }, [role]);

  // Splash hammer-strike spark burst + Splash -> Ready choreography
  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const strikeTimer = window.setTimeout(
      () => {
        if (!prefersReduced) {
          spawnSparkBurst("splash");
        }
      },
      prefersReduced ? 0 : 280,
    );

    const readyTimer = window.setTimeout(
      () => {
        setPhase("ready");
      },
      prefersReduced ? 0 : 680,
    );

    return () => {
      window.clearTimeout(strikeTimer);
      window.clearTimeout(readyTimer);
    };
  }, [splashKey]);

  // Continuous 60 fps spring physics + hydraulic cut + parallax + spark canvas loop
  useEffect(() => {
    const applyGeometry = (
      modeP: number,
      modeV: number,
      roleP: number,
      shearP: number,
      ptrX: number,
      ptrY: number,
      timeSec: number,
    ) => {
      const breatheX = Math.sin(timeSec * 0.9) * 3.5;
      const breatheY = Math.cos(timeSec * 0.7) * 2.5;

      if (band1Ref.current) {
        band1Ref.current.setAttribute(
          "points",
          computeBandPoints(
            BAND_LOGIN[0],
            BAND_REGISTER[0],
            modeP,
            roleP,
            -16,
            8,
            ptrX * 0.4 + breatheX * 0.4,
            ptrY * 0.4 + breatheY * 0.4,
          ),
        );
      }
      if (band2Ref.current) {
        band2Ref.current.setAttribute(
          "points",
          computeBandPoints(
            BAND_LOGIN[1],
            BAND_REGISTER[1],
            modeP,
            roleP,
            -28,
            12,
            ptrX * 0.8 + breatheX * 0.7,
            ptrY * 0.8 + breatheY * 0.7,
          ),
        );
      }
      if (band3Ref.current) {
        band3Ref.current.setAttribute(
          "points",
          computeBandPoints(
            BAND_LOGIN[2],
            BAND_REGISTER[2],
            modeP,
            roleP,
            -40,
            18,
            ptrX * 1.2 + breatheX,
            ptrY * 1.2 + breatheY,
          ),
        );
      }
      if (band4Ref.current) {
        band4Ref.current.setAttribute(
          "points",
          computeBandPoints(
            BAND_LOGIN[3],
            BAND_REGISTER[3],
            modeP,
            roleP,
            -56,
            26,
            ptrX * 1.6 + breatheX * 1.2,
            ptrY * 1.6 + breatheY * 1.2,
          ),
        );
      }

      // 2-layer hydraulic cut: lagging shear blade + velocity-flexing chevron seam
      const { yLeft, yRight } = computeCutY(modeP);
      const chevronBend = clamp(-modeV * 14, -22, 22);
      const yMid = (yLeft + yRight) / 2 + chevronBend;

      const shearY = computeCutY(shearP);
      const shearLagLift = clamp(Math.abs(modeP - shearP) * 26, 2, 16);
      if (shearRef.current) {
        shearRef.current.setAttribute(
          "points",
          `0,${(shearY.yLeft - shearLagLift).toFixed(1)} 215,${(
            (shearY.yLeft + shearY.yRight) / 2 -
            shearLagLift * 0.7
          ).toFixed(1)} 430,${(shearY.yRight - shearLagLift).toFixed(
            1,
          )} 430,64 0,64`,
        );
      }

      if (cutRef.current) {
        cutRef.current.setAttribute(
          "points",
          `0,${yLeft.toFixed(1)} 215,${yMid.toFixed(1)} 430,${yRight.toFixed(
            1,
          )} 430,64 0,64`,
        );
      }

      const linePts = `0,${yLeft.toFixed(1)} 215,${yMid.toFixed(
        1,
      )} 430,${yRight.toFixed(1)}`;
      if (edgeLineRef.current) {
        edgeLineRef.current.setAttribute("points", linePts);
      }
      if (pulseLineRef.current) {
        pulseLineRef.current.setAttribute("points", linePts);
      }

      // Desktop vertical 2-layer hydraulic cut (x in 0..64, y in 0..900)
      const { xTop, xBot } = computeVCutX(modeP);
      const vBend = clamp(-modeV * 14, -22, 22);
      const xMid = (xTop + xBot) / 2 + vBend;

      const vShear = computeVCutX(shearP);
      const vLagLift = clamp(Math.abs(modeP - shearP) * 26, 2, 16);
      if (vShearRef.current) {
        vShearRef.current.setAttribute(
          "points",
          `${(vShear.xTop - vLagLift).toFixed(1)},0 ${(
            (vShear.xTop + vShear.xBot) / 2 -
            vLagLift * 0.7
          ).toFixed(1)},450 ${(vShear.xBot - vLagLift).toFixed(
            1,
          )},900 64,900 64,0`,
        );
      }

      if (vCutRef.current) {
        vCutRef.current.setAttribute(
          "points",
          `${xTop.toFixed(1)},0 ${xMid.toFixed(1)},450 ${xBot.toFixed(
            1,
          )},900 64,900 64,0`,
        );
      }

      const vLinePts = `${xTop.toFixed(1)},0 ${xMid.toFixed(
        1,
      )},450 ${xBot.toFixed(1)},900`;
      if (vEdgeLineRef.current) {
        vEdgeLineRef.current.setAttribute("points", vLinePts);
      }
      if (vPulseLineRef.current) {
        vPulseLineRef.current.setAttribute("points", vLinePts);
      }
    };

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      const p = physicsRef.current;
      applyGeometry(
        p.targetMode,
        0,
        p.targetRole,
        p.targetMode,
        0,
        0,
        0,
      );
      return;
    }

    const canvas = sparkCanvasRef.current;
    const ctx = canvas ? canvas.getContext("2d") : null;

    const resizeCanvas = () => {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 430;
      const h = canvas.clientHeight || 720;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };

    resizeCanvas();
    const ro =
      typeof ResizeObserver !== "undefined" && canvas
        ? new ResizeObserver(resizeCanvas)
        : null;
    if (ro && canvas) {
      ro.observe(canvas);
    }

    let rafId = 0;
    let lastTime = performance.now();

    const stepSpring = (
      pos: number,
      vel: number,
      target: number,
      stiffness: number,
      damping: number,
      dt: number,
    ): [number, number] => {
      const force = (target - pos) * stiffness;
      const accel = force - vel * damping;
      const nextVel = vel + accel * dt;
      const nextPos = pos + nextVel * dt;
      return [nextPos, nextVel];
    };

    const loop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.032);
      lastTime = now;
      const p = physicsRef.current;

      [p.modePos, p.modeVel] = stepSpring(
        p.modePos,
        p.modeVel,
        p.targetMode,
        165,
        14,
        dt,
      );
      [p.rolePos, p.roleVel] = stepSpring(
        p.rolePos,
        p.roleVel,
        p.targetRole,
        175,
        13,
        dt,
      );
      [p.shearPos, p.shearVel] = stepSpring(
        p.shearPos,
        p.shearVel,
        p.targetMode,
        110,
        11,
        dt,
      );
      p.ptrX += (p.targetPtrX - p.ptrX) * Math.min(1, dt * 8);
      p.ptrY += (p.targetPtrY - p.ptrY) * Math.min(1, dt * 8);

      applyGeometry(
        p.modePos,
        p.modeVel,
        p.rolePos,
        p.shearPos,
        p.ptrX,
        p.ptrY,
        now / 1000,
      );

      // Sparks canvas rendering + ambient rising embers
      if (canvas && ctx) {
        const w = canvas.clientWidth || 430;
        const h = canvas.clientHeight || 720;
        ctx.clearRect(0, 0, w, h);

        p.ambientAcc += dt;
        if (p.ambientAcc > 0.36 && p.sparks.length < 40) {
          p.ambientAcc = 0;
          const isDesktop =
            typeof window !== "undefined" && window.innerWidth >= 768;
          p.sparks.push({
            x: isDesktop
              ? w * (0.18 + Math.random() * 0.3)
              : w * (0.45 + Math.random() * 0.52),
            y: isDesktop
              ? h * (0.3 + Math.random() * 0.55)
              : 160 + Math.random() * 110,
            vx: (Math.random() - 0.5) * 18,
            vy: -(24 + Math.random() * 34),
            life: 0,
            maxLife: 1.4 + Math.random() * 1.1,
            size: 1.1 + Math.random() * 1.4,
            color: Math.random() > 0.4 ? "#F59E0B" : "#FCD34D",
            gravity: -6,
          });
        }

        for (let i = p.sparks.length - 1; i >= 0; i--) {
          const s = p.sparks[i];
          s.life += dt;
          if (s.life >= s.maxLife) {
            p.sparks.splice(i, 1);
            continue;
          }
          const prevX = s.x;
          const prevY = s.y;
          s.vx *= Math.pow(0.88, dt * 60);
          s.vy += s.gravity * dt;
          s.x += s.vx * dt;
          s.y += s.vy * dt;

          const alpha = 1 - s.life / s.maxLife;
          ctx.globalAlpha = Math.max(0, alpha);
          ctx.strokeStyle = s.color;
          ctx.lineWidth = s.size;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(prevX, prevY);
          ctx.lineTo(s.x, s.y);
          ctx.stroke();

          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
    };
  }, []);

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;
    physicsRef.current.targetPtrX = clamp(nx * 22, -14, 14);
    physicsRef.current.targetPtrY = clamp(ny * 16, -10, 10);
  }

  function handlePointerLeave() {
    physicsRef.current.targetPtrX = 0;
    physicsRef.current.targetPtrY = 0;
  }

  function replaySplash() {
    setErrorMessage(null);
    setStatusMessage(null);
    setPhase("splash");
    setSplashKey((k) => k + 1);
  }

  function switchMode(nextMode: AuthMode) {
    if (nextMode === mode) return;
    setMode(nextMode);
    setSheenKey((k) => k + 1);
    setErrorMessage(null);
    setStatusMessage(null);
    spawnSparkBurst("seam");
    if (typeof window !== "undefined") {
      document.title =
        nextMode === "register"
          ? "Registrácia | Majstruj"
          : "Prihlásenie | Majstruj";
      const params = new URLSearchParams(window.location.search);
      params.set("role", role);
      const basePath =
        nextMode === "register" ? "/registracia" : "/prihlasenie";
      const nextUrl = `${basePath}?${params.toString()}`;
      window.history.replaceState(null, "", nextUrl);
    }
  }

  function handleRoleChange(nextRole: UserRole) {
    if (nextRole === role) return;
    const dir = nextRole === "craftsman" ? "right" : "left";
    setRoleDirection(dir);
    setRolePulseKey((k) => k + 1);
    setSheenKey((k) => k + 1);
    setRole(nextRole);
    setErrorMessage(null);
    setStatusMessage(null);
    physicsRef.current.shearVel += dir === "right" ? 3.2 : -3.2;
    physicsRef.current.modeVel += dir === "right" ? 1.8 : -1.8;
    spawnSparkBurst(dir === "right" ? "role-right" : "role-left");
  }

  function handleSocialClick(provider: "Apple" | "Google") {
    setErrorMessage(null);
    setStatusMessage(
      `Prihlásenie cez ${provider} zatiaľ nie je aktivované. Použite prosím e-mail a heslo.`,
    );
  }

  async function handleForgotPassword() {
    setErrorMessage(null);
    setStatusMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage(
        "Zadajte najprv svoj e-mail do poľa vyššie a kliknite na Zabudnuté heslo znova.",
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(
        trimmedEmail,
        {
          redirectTo: `${window.location.origin}/auth/confirm?next=/dashboard`,
        },
      );
      if (error) {
        setErrorMessage(
          "Nepodarilo sa odoslať e-mail na obnovu hesla. Skúste to prosím neskôr.",
        );
        return;
      }
      setStatusMessage(
        "Ak účet existuje, poslali sme vám e-mail s odkazom na obnovu hesla.",
      );
    } catch {
      setErrorMessage(
        "Nastala neočakávaná chyba pri obnove hesla. Skúste to prosím znova.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    const trimmedEmail = email.trim();
    const trimmedName = fullName.trim();
    if (isRegister && trimmedName.length < 2) {
      setErrorMessage("Zadajte prosím svoje meno a priezvisko.");
      return;
    }

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage("Zadajte platnú e-mailovú adresu.");
      return;
    }

    if (password.length < 6) {
      setErrorMessage("Heslo musí mať aspoň 6 znakov.");
      return;
    }

    if (isRegister) {
      if (password !== confirmPassword) {
        setErrorMessage("Heslá sa nezhodujú.");
        return;
      }
      if (!acceptedTerms) {
        setErrorMessage("Pre vytvorenie účtu potvrďte súhlas s podmienkami.");
        return;
      }
    }

    const dbRole = role === "craftsman" ? "craftsman" : "client";
    setIsSubmitting(true);

    try {
      const supabase = createClient();

      if (!isRegister) {
        const { error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });

        if (error) {
          const msg = error.message.toLowerCase();
          if (msg.includes("invalid login credentials")) {
            setErrorMessage("Nesprávny e-mail alebo heslo.");
          } else if (msg.includes("email not confirmed")) {
            setErrorMessage("Potvrďte prosím svoju e-mailovú adresu.");
          } else if (msg.includes("too many requests") || error.status === 429) {
            setErrorMessage("Príliš veľa pokusov. Skúste to znova o chvíľu.");
          } else {
            setErrorMessage(
              "Prihlásenie sa nepodarilo. Skontrolujte údaje a skúste znova.",
            );
          }
          return;
        }

        router.replace(safeNextPath);
        router.refresh();
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: {
            full_name: trimmedName,
            role: dbRole,
          },
        },
      });

      if (error) {
        const msg = error.message.toLowerCase();
        if (msg.includes("already registered")) {
          setErrorMessage(
            "Účet s týmto e-mailom už existuje. Skúste sa prihlásiť.",
          );
        } else if (msg.includes("password")) {
          setErrorMessage(
            "Heslo nespĺňa bezpečnostné požiadavky (aspoň 6 znakov).",
          );
        } else if (msg.includes("too many requests") || error.status === 429) {
          setErrorMessage("Príliš veľa pokusov. Skúste to znova o chvíľu.");
        } else {
          setErrorMessage("Registrácia sa nepodarila. Skúste to prosím znova.");
        }
        return;
      }

      if (data.user && data.session) {
        const { error: profileError } = await supabase.from("profiles").upsert(
          {
            id: data.user.id,
            email: trimmedEmail,
            full_name: trimmedName,
            role: dbRole,
          },
          { onConflict: "id" },
        );

        if (profileError) {
          setErrorMessage(
            "Účet bol vytvorený, ale profil sa nepodarilo uložiť. Skúste sa prihlásiť.",
          );
          return;
        }

        if (dbRole === "craftsman") {
          await supabase.from("craftsman_profiles").upsert(
            {
              user_id: data.user.id,
              specialization: initialCraft ? [initialCraft] : [],
              years_experience: 0,
              verified: false,
              rating_avg: 0,
              total_jobs: 0,
            },
            { onConflict: "user_id" },
          );
        }

        router.replace("/dashboard");
        router.refresh();
        return;
      }

      if (data.user && !data.session) {
        setStatusMessage(
          "Účet bol vytvorený. Skontrolujte e-mail a potvrďte registráciu.",
        );
      }
    } catch {
      setErrorMessage(
        "Nastala neočakávaná chyba pri komunikácii so serverom. Skúste to znova.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const initialModeP = isRegister ? 1 : 0;
  const initialRoleP = role === "craftsman" ? 1 : 0;
  const initialCutY = computeCutY(initialModeP);
  const initialLinePts = `0,${initialCutY.yLeft.toFixed(
    1,
  )} 215,${((initialCutY.yLeft + initialCutY.yRight) / 2).toFixed(
    1,
  )} 430,${initialCutY.yRight.toFixed(1)}`;
  const initialVCutX = computeVCutX(initialModeP);
  const initialVLinePts = `${initialVCutX.xTop.toFixed(1)},0 ${(
    (initialVCutX.xTop + initialVCutX.xBot) /
    2
  ).toFixed(1)},450 ${initialVCutX.xBot.toFixed(1)},900`;

  return (
    <div className="min-h-dvh w-full bg-carbon-steel sm:py-6 sm:px-4 md:p-0 flex flex-col sm:justify-center md:block">
      <div
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="min-h-dvh w-full max-w-[430px] mx-auto bg-carbon-steel flex flex-col relative overflow-hidden sm:min-h-[min(780px,calc(100dvh-3rem))] sm:rounded-[12px] sm:border sm:border-dark-outline sm:shadow-2xl md:max-w-none md:mx-0 md:min-h-dvh md:rounded-none md:border-0 md:shadow-none md:flex-row"
      >
        {/* Full-card Welding Sparks Canvas Overlay */}
        <canvas
          ref={sparkCanvasRef}
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none z-20"
        />

        {/* Flying PWA Splash -> Top-Left Header Brand Mark */}
        <Link
          key={splashKey}
          href="/"
          aria-hidden={isRegister}
          tabIndex={isSplash || isRegister ? -1 : 0}
          className={cn(
            "z-40 flex items-center gap-2 rounded-[6px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-craft-amber origin-center transition-[top,left,transform,opacity] duration-[680ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
            "absolute",
            isSplash
              ? "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 scale-[1.45] opacity-100 pointer-events-none"
              : isRegister
                ? "top-8 left-6 md:top-8 md:left-8 lg:top-10 lg:left-12 xl:left-16 translate-x-[-16px] translate-y-0 scale-100 opacity-0 pointer-events-none"
                : "top-8 left-6 md:top-8 md:left-8 lg:top-10 lg:left-12 xl:left-16 translate-x-0 translate-y-0 scale-100 opacity-100",
          )}
        >
          <div
            className="hi-splash-mark w-9 h-9 rounded-[6px] bg-charcoal border border-dark-outline flex items-center justify-center shrink-0"
            aria-hidden="true"
          >
            <MajstrujMark />
          </div>
          <span className="hi-splash-word font-display text-[20px] leading-[26px] font-bold text-light-surface tracking-[-0.015em] whitespace-nowrap">
            Majstruj<span className="text-craft-amber">.</span>
          </span>
        </Link>

        {/* Left / Top Dark Architectural Header */}
        <header
          className={cn(
            "relative bg-carbon-steel pt-8 pb-[76px] px-6 flex flex-col justify-between overflow-hidden transition-[height] duration-[620ms] ease-[cubic-bezier(0.22,1,0.36,1)] shrink-0 md:w-[46%] lg:w-[50%] xl:w-[52%] md:h-auto md:min-h-dvh md:pt-8 md:pb-10 lg:pt-10 lg:pb-12 md:pl-8 lg:pl-12 xl:pl-16 md:pr-20 lg:pr-24 xl:pr-28",
            isRegister ? "h-[278px]" : "h-[348px]",
          )}
        >
          {/* Drifting Blueprint Technical Grid (hidden during splash) */}
          <div
            aria-hidden="true"
            className={cn(
              "hi-blueprint-grid absolute inset-0 z-0 pointer-events-none transition-opacity duration-500",
              isSplash
                ? "opacity-0"
                : role === "craftsman"
                  ? "opacity-90"
                  : "opacity-35",
            )}
          />

          {/* Full-width 4 Overscanned Diagonal Bands */}
          <div
            aria-hidden="true"
            className="absolute inset-0 z-[4] pointer-events-none select-none"
          >
            <svg
              className="w-full h-full block"
              viewBox="0 0 430 360"
              fill="none"
              preserveAspectRatio="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <g
                className={cn(
                  "transition-[transform,opacity] duration-[680ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
                  isSplash
                    ? "translate-x-[150px] -translate-y-[100px] opacity-0"
                    : "translate-x-0 translate-y-0 opacity-100",
                )}
              >
                <polygon
                  ref={band1Ref}
                  points={computeBandPoints(
                    BAND_LOGIN[0],
                    BAND_REGISTER[0],
                    initialModeP,
                    initialRoleP,
                    -16,
                    8,
                    0,
                    0,
                  )}
                  className="text-charcoal"
                  fill="currentColor"
                />
              </g>
              <g
                className={cn(
                  "transition-[transform,opacity] duration-[680ms] ease-[cubic-bezier(0.22,1,0.36,1)] delay-[45ms]",
                  isSplash
                    ? "translate-x-[145px] -translate-y-[95px] opacity-0"
                    : "translate-x-0 translate-y-0 opacity-100",
                )}
              >
                <polygon
                  ref={band2Ref}
                  points={computeBandPoints(
                    BAND_LOGIN[1],
                    BAND_REGISTER[1],
                    initialModeP,
                    initialRoleP,
                    -28,
                    12,
                    0,
                    0,
                  )}
                  className="text-deep-copper"
                  fill="currentColor"
                />
              </g>
              <g
                className={cn(
                  "transition-[transform,opacity] duration-[680ms] ease-[cubic-bezier(0.22,1,0.36,1)] delay-[90ms]",
                  isSplash
                    ? "translate-x-[135px] -translate-y-[90px] opacity-0"
                    : "translate-x-0 translate-y-0 opacity-100",
                )}
              >
                <polygon
                  ref={band3Ref}
                  points={computeBandPoints(
                    BAND_LOGIN[2],
                    BAND_REGISTER[2],
                    initialModeP,
                    initialRoleP,
                    -40,
                    18,
                    0,
                    0,
                  )}
                  className="text-warm-bronze"
                  fill="currentColor"
                />
              </g>
              <g
                className={cn(
                  "transition-[transform,opacity] duration-[680ms] ease-[cubic-bezier(0.22,1,0.36,1)] delay-[135ms]",
                  isSplash
                    ? "translate-x-[120px] -translate-y-[80px] opacity-0"
                    : "translate-x-0 translate-y-0 opacity-100",
                )}
              >
                <polygon
                  ref={band4Ref}
                  points={computeBandPoints(
                    BAND_LOGIN[3],
                    BAND_REGISTER[3],
                    initialModeP,
                    initialRoleP,
                    -56,
                    26,
                    0,
                    0,
                  )}
                  className="text-craft-amber"
                  fill="currentColor"
                />
              </g>
            </svg>
          </div>

          {/* Subtle left-side readability scrim on tablet/desktop */}
          <div
            aria-hidden="true"
            className="hidden md:block absolute inset-0 z-[5] pointer-events-none bg-gradient-to-r from-carbon-steel/80 via-carbon-steel/35 to-transparent"
          />

          {/* Top Bar Controls (Left: Back in register, Right: Replay + home icon) */}
          <div className="relative z-30 flex items-center justify-between min-h-[36px] pointer-events-none">
            <button
              type="button"
              onClick={() => switchMode("login")}
              aria-hidden={!isRegister || isSplash}
              tabIndex={isRegister && isReady ? 0 : -1}
              className={cn(
                "h-9 inline-flex items-center gap-1.5 text-[14px] font-medium text-light-surface hover:text-craft-amber rounded-[6px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-craft-amber transition-all duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer whitespace-nowrap",
                isRegister && isReady
                  ? "opacity-100 translate-x-0 pointer-events-auto"
                  : "opacity-0 translate-x-3 pointer-events-none",
              )}
            >
              <ArrowLeftIcon />
              <span>Späť</span>
            </button>

            <div
              className={cn(
                "flex items-center gap-2 transition-all duration-[480ms] ease-[cubic-bezier(0.22,1,0.36,1)] delay-[140ms]",
                isReady
                  ? "opacity-100 translate-y-0 pointer-events-auto"
                  : "opacity-0 -translate-y-2 pointer-events-none",
              )}
            >
              <button
                type="button"
                onClick={replaySplash}
                aria-label="Prehrať animáciu znova"
                title="Prehrať animáciu znova"
                className="w-9 h-9 rounded-[6px] bg-charcoal/85 border border-dark-outline flex items-center justify-center shrink-0 text-light-surface hover:text-craft-amber hover:border-craft-amber transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-craft-amber"
              >
                <ReplayIcon />
              </button>

              {isRegister && (
                <Link
                  href="/"
                  aria-label="Späť na úvod Majstruj"
                  className="w-9 h-9 rounded-[6px] bg-charcoal/90 border border-dark-outline flex items-center justify-center shrink-0 hover:border-craft-amber transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-craft-amber"
                >
                  <MajstrujMark className="w-5 h-5" />
                </Link>
              )}
            </div>
          </div>

          {/* Cross-fading Header Titles + Desktop Role Highlights */}
          <div
            className={cn(
              "relative z-10 flex flex-col gap-2 md:gap-6 lg:gap-8 max-w-[310px] md:max-w-[360px] lg:max-w-[460px] transition-[opacity,transform] duration-[620ms] ease-[cubic-bezier(0.22,1,0.36,1)] delay-[100ms]",
              isReady
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-6 pointer-events-none",
            )}
          >
            <div className="relative h-[82px] md:h-[116px] lg:h-[136px]">
              {/* Login headline */}
              <div
                aria-hidden={isRegister}
                className={cn(
                  "absolute inset-x-0 bottom-0 flex flex-col gap-1 md:gap-2.5 lg:gap-3 transition-[opacity,transform] duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
                  isRegister
                    ? "opacity-0 -translate-y-4 pointer-events-none"
                    : "opacity-100 translate-y-0",
                )}
              >
                <h1 className="font-display text-[28px] leading-[34px] md:text-[34px] lg:text-[42px] xl:text-[48px] md:leading-[1.1] lg:leading-[1.08] tracking-[-0.025em] font-bold text-light-surface text-balance">
                  Vitajte späť
                </h1>
                <p className="text-[15px] leading-[22px] lg:text-[17px] md:leading-[23px] lg:leading-[26px] text-dark-on-surface-variant text-pretty">
                  Prihláste sa do svojho účtu Majstruj.
                </p>
              </div>

              {/* Register headline */}
              <div
                aria-hidden={!isRegister}
                className={cn(
                  "absolute inset-x-0 bottom-0 flex flex-col gap-1 md:gap-2.5 lg:gap-3 transition-[opacity,transform] duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
                  isRegister
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 translate-y-4 pointer-events-none",
                )}
              >
                <h1 className="font-display text-[28px] leading-[34px] md:text-[34px] lg:text-[42px] xl:text-[48px] md:leading-[1.1] lg:leading-[1.08] tracking-[-0.025em] font-bold text-light-surface text-balance">
                  Vytvoriť účet
                </h1>
                <p className="text-[15px] leading-[22px] lg:text-[17px] md:leading-[23px] lg:leading-[26px] text-dark-on-surface-variant text-pretty">
                  Začnite zadávať dopyty alebo získavať zákazky.
                </p>
              </div>
            </div>

            {/* Desktop-only role-synced highlights */}
            <div className="hidden md:block relative min-h-[112px]">
              <ul
                aria-hidden={role !== "homeowner"}
                className={cn(
                  "flex flex-col gap-3 text-[14px] leading-[20px] text-dark-on-surface-variant transition-[opacity,transform] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
                  role === "homeowner"
                    ? "opacity-100 translate-x-0"
                    : "absolute inset-0 opacity-0 -translate-x-4 pointer-events-none",
                )}
              >
                {DESKTOP_HIGHLIGHTS.homeowner.map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <span className="mt-2 h-1.5 w-1.5 rounded-full bg-craft-amber shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <ul
                aria-hidden={role !== "craftsman"}
                className={cn(
                  "flex flex-col gap-3 text-[14px] leading-[20px] text-dark-on-surface-variant transition-[opacity,transform] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
                  role === "craftsman"
                    ? "opacity-100 translate-x-0"
                    : "absolute inset-0 opacity-0 translate-x-4 pointer-events-none",
                )}
              >
                {DESKTOP_HIGHLIGHTS.craftsman.map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <span className="mt-2 h-1.5 w-1.5 rounded-full bg-craft-amber shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Desktop-only bottom legal bar on left dark panel */}
          <div
            className={cn(
              "hidden md:flex relative z-10 items-center justify-between gap-4 pt-5 lg:pt-6 border-t border-dark-outline text-[12px] text-dark-on-surface-variant transition-opacity duration-500 delay-[200ms]",
              isReady ? "opacity-100" : "opacity-0 pointer-events-none",
            )}
          >
            <span>© 2026 Majstruj</span>
            <div className="flex items-center gap-5">
              <Link
                href="/podmienky"
                className="hover:text-light-surface transition-colors duration-150"
              >
                Podmienky
              </Link>
              <Link
                href="/ochrana-osobnych-udajov"
                className="hover:text-light-surface transition-colors duration-150"
              >
                GDPR
              </Link>
            </div>
          </div>
        </header>

        {/* Rising (mobile) / Sliding-from-right (desktop) White Form Sheet + 64px 2-Layer Hydraulic Cut */}
        <div
          className={cn(
            "relative z-10 -mt-16 md:mt-0 flex-1 md:w-[54%] lg:w-[50%] xl:w-[48%] md:min-h-dvh md:bg-light-surface flex flex-col transition-transform duration-[700ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
            isSplash
              ? "translate-y-full md:translate-y-0 md:translate-x-[calc(100%+64px)]"
              : "translate-y-0 md:translate-x-0",
          )}
        >
          {/* Mobile Horizontal 64px Hydraulic Diagonal Cut */}
          <div
            className="md:hidden w-full bg-transparent leading-none -mb-px overflow-visible"
            aria-hidden="true"
          >
            <svg
              className="w-full h-16 block overflow-visible"
              viewBox="0 0 430 64"
              preserveAspectRatio="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Lagging amber shear blade */}
              <polygon
                ref={shearRef}
                points={`0,${(initialCutY.yLeft - 2).toFixed(1)} 215,${(
                  (initialCutY.yLeft + initialCutY.yRight) / 2 -
                  1.4
                ).toFixed(1)} 430,${(initialCutY.yRight - 2).toFixed(
                  1,
                )} 430,64 0,64`}
                className="text-craft-amber"
                fill="currentColor"
                opacity="0.92"
              />
              {/* Main white chevron-flexing cut */}
              <polygon
                ref={cutRef}
                points={`${initialLinePts} 430,64 0,64`}
                className="text-light-surface"
                fill="currentColor"
              />
              {/* Razor amber seam hugging the flexing edge */}
              <polyline
                ref={edgeLineRef}
                points={initialLinePts}
                fill="none"
                stroke="#D97706"
                strokeWidth="3"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
              {/* Bright gold seam sweep pulse on role switch */}
              {rolePulseKey > 0 && (
                <polyline
                  key={rolePulseKey}
                  ref={pulseLineRef}
                  points={initialLinePts}
                  fill="none"
                  stroke="#FCD34D"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray="110 520"
                  vectorEffect="non-scaling-stroke"
                  className={
                    roleDirection === "right"
                      ? "hi-seam-sweep-right"
                      : "hi-seam-sweep-left"
                  }
                />
              )}
            </svg>
          </div>

          {/* Desktop Vertical 64px Hydraulic Diagonal Cut */}
          <div
            className="hidden md:block absolute top-0 bottom-0 -left-16 w-16 h-full pointer-events-none z-10 overflow-visible"
            aria-hidden="true"
          >
            <svg
              className="w-full h-full block overflow-visible"
              viewBox="0 0 64 900"
              preserveAspectRatio="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Lagging amber shear blade */}
              <polygon
                ref={vShearRef}
                points={`${(initialVCutX.xTop - 2).toFixed(1)},0 ${(
                  (initialVCutX.xTop + initialVCutX.xBot) / 2 -
                  1.4
                ).toFixed(1)},450 ${(initialVCutX.xBot - 2).toFixed(
                  1,
                )},900 64,900 64,0`}
                className="text-craft-amber"
                fill="currentColor"
                opacity="0.92"
              />
              {/* Main white chevron-flexing cut */}
              <polygon
                ref={vCutRef}
                points={`${initialVLinePts} 64,900 64,0`}
                className="text-light-surface"
                fill="currentColor"
              />
              {/* Razor amber seam hugging the flexing edge */}
              <polyline
                ref={vEdgeLineRef}
                points={initialVLinePts}
                fill="none"
                stroke="#D97706"
                strokeWidth="3"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
              {/* Bright gold seam sweep pulse on role switch */}
              {rolePulseKey > 0 && (
                <polyline
                  key={`v-${rolePulseKey}`}
                  ref={vPulseLineRef}
                  points={initialVLinePts}
                  fill="none"
                  stroke="#FCD34D"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray="220 980"
                  vectorEffect="non-scaling-stroke"
                  className={
                    roleDirection === "right"
                      ? "hi-vseam-sweep-down"
                      : "hi-vseam-sweep-up"
                  }
                />
              )}
            </svg>
          </div>

          {/* Crisp White Form Sheet */}
          <main className="flex-1 bg-light-surface px-6 pt-2 pb-8 flex flex-col justify-between md:justify-center md:px-8 lg:px-10 xl:px-14 md:py-8 lg:py-10 xl:py-12">
            <div className="w-full md:max-w-[420px] md:mx-auto flex-1 md:flex-none flex flex-col justify-between gap-6">
            <div className="flex flex-col gap-4">
              {/* Segmented Role Switcher (cascade 1) */}
              <div
                className={cn(
                  "flex flex-col gap-1.5 transition-[opacity,transform] duration-[500ms] ease-[cubic-bezier(0.22,1,0.36,1)] delay-[160ms]",
                  isReady
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 translate-y-4",
                )}
              >
                <div
                  role="tablist"
                  aria-label="Typ účtu"
                  className="relative grid grid-cols-2 p-1 rounded-[8px] bg-light-surface-container border border-divider"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-[6px] bg-light-surface border border-divider overflow-hidden transition-transform duration-[380ms] ease-[cubic-bezier(0.34,1.35,0.64,1)] pointer-events-none after:content-[''] after:absolute after:inset-x-3 after:bottom-0 after:h-[2px] after:rounded-full after:bg-craft-amber",
                      role === "craftsman" ? "translate-x-full" : "translate-x-0",
                    )}
                  />
                  <button
                    role="tab"
                    type="button"
                    id="tab-homeowner"
                    aria-selected={role === "homeowner"}
                    tabIndex={role === "homeowner" ? 0 : -1}
                    onClick={() => handleRoleChange("homeowner")}
                    className={cn(
                      "relative z-10 inline-flex items-center justify-center gap-2 min-h-[40px] px-2.5 sm:px-3 py-1 rounded-[6px] text-[13px] leading-[18px] font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-carbon-steel",
                      role === "homeowner"
                        ? "text-light-on-surface"
                        : "text-light-on-surface-variant hover:text-light-on-surface",
                    )}
                  >
                    <span
                      key={role === "homeowner" ? `home-${rolePulseKey}` : "home"}
                      className={cn(
                        "inline-flex transition-colors duration-200",
                        role === "homeowner" && "text-craft-amber",
                        role === "homeowner" &&
                          rolePulseKey > 0 &&
                          "hi-home-pop",
                      )}
                    >
                      <HomeIcon />
                    </span>
                    <span>Zákazník</span>
                  </button>
                  <button
                    role="tab"
                    type="button"
                    id="tab-craftsman"
                    aria-selected={role === "craftsman"}
                    tabIndex={role === "craftsman" ? 0 : -1}
                    onClick={() => handleRoleChange("craftsman")}
                    className={cn(
                      "relative z-10 inline-flex items-center justify-center gap-2 min-h-[40px] px-2.5 sm:px-3 py-1 rounded-[6px] text-[13px] leading-[18px] font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-carbon-steel",
                      role === "craftsman"
                        ? "text-light-on-surface"
                        : "text-light-on-surface-variant hover:text-light-on-surface",
                    )}
                  >
                    <span
                      key={
                        role === "craftsman"
                          ? `wrench-${rolePulseKey}`
                          : "wrench"
                      }
                      className={cn(
                        "inline-flex transition-colors duration-200",
                        role === "craftsman" && "text-craft-amber",
                        role === "craftsman" &&
                          rolePulseKey > 0 &&
                          "hi-wrench-tilt",
                      )}
                    >
                      <HandymanIcon />
                    </span>
                    <span>Remeselník</span>
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 px-1">
                  <div className="relative flex-1 min-h-[20px] overflow-hidden">
                    <p
                      aria-hidden={role !== "homeowner"}
                      className={cn(
                        "text-[13px] leading-[18px] text-light-on-surface-variant transition-[opacity,transform] duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
                        role === "homeowner"
                          ? "opacity-100 translate-x-0"
                          : "absolute inset-0 opacity-0 -translate-x-4 pointer-events-none",
                      )}
                    >
                      {ROLE_HINTS.homeowner[mode]}
                    </p>
                    <p
                      aria-hidden={role !== "craftsman"}
                      className={cn(
                        "text-[13px] leading-[18px] text-light-on-surface-variant transition-[opacity,transform] duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
                        role === "craftsman"
                          ? "opacity-100 translate-x-0"
                          : "absolute inset-0 opacity-0 translate-x-4 pointer-events-none",
                      )}
                    >
                      {ROLE_HINTS.craftsman[mode]}
                    </p>
                  </div>
                  {craftLabel && isRegister && role === "homeowner" && (
                    <span className="shrink-0 text-[12px] leading-[16px] font-medium px-2 py-0.5 rounded-[6px] bg-light-surface-container border border-divider text-light-on-surface">
                      {craftLabel}
                    </span>
                  )}
                </div>
              </div>

              {/* Auth Form (cascade 2) */}
              <form
                onSubmit={handleSubmit}
                className={cn(
                  "flex flex-col gap-4 transition-[opacity,transform] duration-[520ms] ease-[cubic-bezier(0.22,1,0.36,1)] delay-[230ms]",
                  isReady
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 translate-y-4",
                )}
                noValidate
              >
                {/* Smooth Expand: Full Name (register only) */}
                <div
                  aria-hidden={!isRegister}
                  className={cn(
                    "grid transition-[grid-template-rows,opacity,transform,margin] duration-[480ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
                    isRegister
                      ? "grid-rows-[1fr] opacity-100 translate-y-0"
                      : "grid-rows-[0fr] opacity-0 -translate-y-2 -mb-4 pointer-events-none",
                  )}
                >
                  <div className="overflow-hidden">
                    <label className="flex flex-col gap-1 w-full pb-0.5">
                      <span className="text-[13px] leading-[18px] font-medium text-light-on-surface">
                        Meno a priezvisko
                      </span>
                      <input
                        name="fullName"
                        type="text"
                        autoComplete="name"
                        tabIndex={isRegister ? 0 : -1}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Ján Novák"
                        className="w-full min-h-[48px] px-4 rounded-[8px] bg-light-surface border border-divider text-[15px] leading-[22px] text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-outline-strong focus:ring-1 focus:ring-light-outline-strong transition-colors duration-150"
                      />
                    </label>
                  </div>
                </div>

                {/* E-mail */}
                <label className="flex flex-col gap-1 w-full">
                  <span className="text-[13px] leading-[18px] font-medium text-light-on-surface">
                    E-mail
                  </span>
                  <input
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="meno@domena.sk"
                    required
                    className="w-full min-h-[48px] px-4 rounded-[8px] bg-light-surface border border-divider text-[15px] leading-[22px] text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-outline-strong focus:ring-1 focus:ring-light-outline-strong transition-colors duration-150"
                  />
                </label>

                {/* Password */}
                <div className="flex flex-col gap-1 w-full">
                  <label
                    htmlFor="auth-password-input"
                    className="flex flex-col gap-1 w-full"
                  >
                    <span className="text-[13px] leading-[18px] font-medium text-light-on-surface">
                      Heslo
                    </span>
                    <div className="relative flex items-center w-full">
                      <input
                        id="auth-password-input"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        autoComplete={
                          isRegister ? "new-password" : "current-password"
                        }
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={
                          isRegister ? "Aspoň 6 znakov" : "Zadajte svoje heslo"
                        }
                        required
                        className="w-full min-h-[48px] pl-4 pr-12 rounded-[8px] bg-light-surface border border-divider text-[15px] leading-[22px] text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-outline-strong focus:ring-1 focus:ring-light-outline-strong transition-colors duration-150"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? "Skryť heslo" : "Zobraziť heslo"}
                        aria-pressed={showPassword}
                        className="absolute right-1 inline-flex items-center justify-center w-10 h-10 rounded-[6px] text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-carbon-steel"
                      >
                        {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                      </button>
                    </div>
                  </label>

                  {/* Forgot password (login only) */}
                  <div
                    aria-hidden={isRegister}
                    className={cn(
                      "grid transition-[grid-template-rows,opacity] duration-[360ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
                      isRegister
                        ? "grid-rows-[0fr] opacity-0 pointer-events-none"
                        : "grid-rows-[1fr] opacity-100",
                    )}
                  >
                    <div className="overflow-hidden flex justify-end pt-1">
                      <button
                        type="button"
                        tabIndex={isRegister ? -1 : 0}
                        disabled={isSubmitting}
                        onClick={handleForgotPassword}
                        className="text-[13px] leading-[18px] font-medium text-light-on-surface hover:text-craft-amber transition-colors duration-150 py-1 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        Zabudnuté heslo?
                      </button>
                    </div>
                  </div>
                </div>

                {/* Smooth Expand: Confirm password + Terms (register only) */}
                <div
                  aria-hidden={!isRegister}
                  className={cn(
                    "grid transition-[grid-template-rows,opacity,transform,margin] duration-[480ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
                    isRegister
                      ? "grid-rows-[1fr] opacity-100 translate-y-0"
                      : "grid-rows-[0fr] opacity-0 -translate-y-2 -mb-4 pointer-events-none",
                  )}
                >
                  <div className="overflow-hidden flex flex-col gap-3">
                    <label
                      htmlFor="auth-confirm-password-input"
                      className="flex flex-col gap-1 w-full"
                    >
                      <span className="text-[13px] leading-[18px] font-medium text-light-on-surface">
                        Potvrdenie hesla
                      </span>
                      <div className="relative flex items-center w-full">
                        <input
                          id="auth-confirm-password-input"
                          name="confirmPassword"
                          type={showConfirmPassword ? "text" : "password"}
                          autoComplete="new-password"
                          tabIndex={isRegister ? 0 : -1}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Zopakujte heslo"
                          className="w-full min-h-[48px] pl-4 pr-12 rounded-[8px] bg-light-surface border border-divider text-[15px] leading-[22px] text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-outline-strong focus:ring-1 focus:ring-light-outline-strong transition-colors duration-150"
                        />
                        <button
                          type="button"
                          tabIndex={isRegister ? 0 : -1}
                          onClick={() => setShowConfirmPassword((prev) => !prev)}
                          aria-label={
                            showConfirmPassword ? "Skryť heslo" : "Zobraziť heslo"
                          }
                          aria-pressed={showConfirmPassword}
                          className="absolute right-1 inline-flex items-center justify-center w-10 h-10 rounded-[6px] text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-carbon-steel"
                        >
                          {showConfirmPassword ? <EyeOffIcon /> : <EyeIcon />}
                        </button>
                      </div>
                    </label>

                    <label className="flex items-start gap-2.5 text-[12px] leading-[17px] text-light-on-surface-variant cursor-pointer pb-0.5">
                      <input
                        type="checkbox"
                        tabIndex={isRegister ? 0 : -1}
                        checked={acceptedTerms}
                        onChange={(e) => setAcceptedTerms(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded-[4px] border border-divider accent-craft-amber shrink-0"
                      />
                      <span>
                        Súhlasím s{" "}
                        <Link
                          href="/podmienky"
                          tabIndex={isRegister ? 0 : -1}
                          className="text-light-on-surface underline underline-offset-2 hover:text-craft-amber"
                        >
                          obchodnými podmienkami
                        </Link>{" "}
                        a{" "}
                        <Link
                          href="/ochrana-osobnych-udajov"
                          tabIndex={isRegister ? 0 : -1}
                          className="text-light-on-surface underline underline-offset-2 hover:text-craft-amber"
                        >
                          ochranou osobných údajov
                        </Link>
                        .
                      </span>
                    </label>
                  </div>
                </div>

                {/* Error / Status feedback */}
                {errorMessage && (
                  <p
                    role="alert"
                    className="text-[13px] leading-[18px] text-light-error bg-[#FEF2F2] border border-[#FECACA] rounded-[8px] px-3.5 py-2.5"
                  >
                    {errorMessage}
                  </p>
                )}

                {statusMessage && (
                  <p
                    role="status"
                    aria-live="polite"
                    className="text-[13px] leading-[18px] text-light-on-surface bg-light-surface-container border border-divider rounded-[8px] px-3.5 py-2.5 text-center"
                  >
                    {statusMessage}
                  </p>
                )}

                {/* Primary Craft Amber CTA with metallic sheen */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="hi-btn-sheen relative overflow-hidden w-full inline-flex items-center justify-center min-h-[48px] px-6 py-2 rounded-[8px] bg-craft-amber text-on-craft-amber text-[15px] leading-[20px] font-semibold transition-opacity duration-150 hover:opacity-95 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-carbon-steel focus-visible:ring-offset-2 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  <span
                    aria-hidden="true"
                    className="hi-hover-sheen pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent opacity-0"
                  />
                  {sheenKey > 0 && (
                    <span
                      key={sheenKey}
                      aria-hidden="true"
                      className="hi-cta-sheen pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/50 to-transparent"
                    />
                  )}
                  <span className="relative z-10">
                    {isSubmitting
                      ? isRegister
                        ? "Vytváram účet…"
                        : "Prihlasujem…"
                      : isRegister
                        ? role === "craftsman"
                          ? "Vytvoriť účet remeselníka"
                          : "Vytvoriť účet zákazníka"
                        : "Prihlásiť sa"}
                  </span>
                </button>
              </form>

              {/* Divider + Social buttons (cascade 3) */}
              <div
                className={cn(
                  "flex flex-col gap-4 transition-[opacity,transform] duration-[540ms] ease-[cubic-bezier(0.22,1,0.36,1)] delay-[300ms]",
                  isReady
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 translate-y-4",
                )}
              >
                <div className="flex items-center gap-4 py-1">
                  <div className="h-px flex-1 bg-divider" />
                  <span className="text-[12px] leading-[16px] font-medium text-light-on-surface-variant shrink-0">
                    alebo pokračovať cez
                  </span>
                  <div className="h-px flex-1 bg-divider" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => handleSocialClick("Apple")}
                    aria-label="Pokračovať cez Apple"
                    className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 py-2 rounded-[8px] bg-light-surface text-light-on-surface border border-divider text-[15px] leading-[20px] font-semibold transition-colors duration-150 hover:bg-light-surface-container-low cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-carbon-steel"
                  >
                    <AppleLogo />
                    <span>Apple</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSocialClick("Google")}
                    aria-label="Pokračovať cez Google"
                    className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 py-2 rounded-[8px] bg-light-surface text-light-on-surface border border-divider text-[15px] leading-[20px] font-semibold transition-colors duration-150 hover:bg-light-surface-container-low cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-carbon-steel"
                  >
                    <GoogleLogo />
                    <span>Google</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Bottom Mode Switch Footer */}
            <footer
              className={cn(
                "pt-2 text-center transition-[opacity,transform] duration-[560ms] ease-[cubic-bezier(0.22,1,0.36,1)] delay-[340ms]",
                isReady
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-3",
              )}
            >
              <p className="text-[13px] leading-[18px] text-light-on-surface-variant">
                {isRegister ? "Už máte účet?" : "Nemáte účet?"}{" "}
                <button
                  type="button"
                  onClick={() => switchMode(isRegister ? "login" : "register")}
                  className="font-medium text-light-on-surface underline underline-offset-4 decoration-divider hover:text-craft-amber transition-colors duration-150 cursor-pointer"
                >
                  {isRegister ? "Prihlásiť sa" : "Vytvoriť účet"}
                </button>
              </p>
            </footer>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
