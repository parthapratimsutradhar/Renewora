import { Check } from "lucide-react";
import React from "react";

interface ToastProps {
  message: string;
}

export default function Toast({ message }: ToastProps) {
  return (
    <div className="toast">
      <Check size={17} /> {message}
    </div>
  );
}
