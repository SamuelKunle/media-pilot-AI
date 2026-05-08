import Link from "next/link";
import { Sparkles } from "lucide-react";

interface LogoProps {
  size?: "sm" | "md" | "lg" | "xl";
  showText?: boolean;
  className?: string;
  asLink?: boolean;
}

const heightClasses = {
  sm: "h-10",
  md: "h-14",
  lg: "h-20",
  xl: "h-28",
};

const iconSizeClasses = {
  sm: "w-8 h-8",
  md: "w-10 h-10",
  lg: "w-12 h-12",
  xl: "w-16 h-16",
};

export function Logo({ size = "md", showText = true, className = "", asLink = true }: LogoProps) {
  const content = (
    <div className={`flex items-center gap-2 ${heightClasses[size]} ${asLink ? "group-hover:scale-105" : ""} transition-transform`}>
      <div className="w-9 h-9 rounded-xl gradient-primary flex items-center justify-center">
        <Sparkles className="w-5 h-5 text-white" />
      </div>
      {showText ? <span className="font-semibold tracking-tight">MediaPilot AI</span> : null}
    </div>
  );

  if (asLink) {
    return (
      <Link href="/" className={`flex items-center group ${className}`}>
        {content}
      </Link>
    );
  }

  return (
    <div className={`flex items-center ${className}`}>
      {content}
    </div>
  );
}

// Just the logo icon (left portion) without text — uses the full logo but constrained to square
export function LogoIcon({ size = "md", className = "" }: { size?: "sm" | "md" | "lg" | "xl"; className?: string }) {
  return (
    <div className={`${iconSizeClasses[size]} rounded-xl gradient-primary flex items-center justify-center ${className}`}>
      <Sparkles className="w-5 h-5 text-white" />
    </div>
  );
}
