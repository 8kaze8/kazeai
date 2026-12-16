"use client";
/**
 * The clock (os.js `tick`, P-LAY-19, P-NAV-06): local HH:MM (en-GB, 24 h),
 * refreshed every 10 s. A click switches to hobbit time (meal names).
 * Empty on the server: the visitor's clock is not the server's.
 */
import { useEffect, useState } from "react";
import { bus } from "../model/bus";

export interface Meal {
  before: number;
  name: string;
}

export function mealFor(hour: number, meals: readonly Meal[]): string {
  return (
    (meals.find((m) => hour < m.before) ?? meals[meals.length - 1])?.name ?? ""
  );
}

export function Clock({ label, meals }: { label: string; meals: Meal[] }) {
  const [hobbit, setHobbit] = useState(false);
  const [text, setText] = useState("");
  useEffect(() => {
    const tick = () => {
      const d = new Date();
      setText(
        hobbit
          ? mealFor(d.getHours(), meals)
          : d.toLocaleTimeString("en-GB", {
              hour: "2-digit",
              minute: "2-digit",
            }),
      );
    };
    tick();
    const id = setInterval(tick, 10000);
    return () => clearInterval(id);
  }, [hobbit, meals]);
  return (
    <button
      type="button"
      className="clock"
      aria-label={label}
      onClick={() => {
        setHobbit(!hobbit);
        bus.emit("clock", { hobbit: !hobbit });
      }}
    >
      {text}
    </button>
  );
}
