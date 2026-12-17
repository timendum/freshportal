type HandleStateChangeType = (state: boolean) => void;

const wTypes = ["excerpt", "simple"] as const;

const wColors = ["gray", "red", "amber", "green", "amber", "teal", "indigo", "fuchsia"] as const;
// sync with globals.css

interface WidgetType {
  id: string;
  color: (typeof wColors)[number];
  sizeLimit?: number;
  wType?: (typeof wTypes)[number];
}

type Command =
  | { name: "toggleCollapse" }
  | { name: "toggleConfiguring" }
  | { name: "size"; data: number }
  | { name: "wType"; data: string }
  | { name: "color"; data: string }
  | { name: "reset" }
  | { name: "save" }
  | { name: "remove" }
  | { name: "readAll"; data?: string };

type HandleCommandType = (cmd: Command) => void;

type WidgetList = [WidgetType[], WidgetType[], WidgetType[]];

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null;
}

function isWidgetColor(val: unknown): val is (typeof wColors)[number] {
  return wColors.some((c) => c === val);
}

function isWidgetWType(val: unknown): val is (typeof wTypes)[number] {
  return wTypes.some((t) => t === val);
}

function isWidgetType(obj: unknown): obj is WidgetType {
  if (!isRecord(obj)) return false;
  return (
    typeof obj.id === "string" &&
    isWidgetColor(obj.color) &&
    (obj.sizeLimit === undefined || (typeof obj.sizeLimit === "number" && obj.sizeLimit > 0)) &&
    (obj.wType === undefined || isWidgetWType(obj.wType))
  );
}

function isWidgetList(obj: unknown): obj is WidgetList {
  return (
    Array.isArray(obj) &&
    obj.length === 3 &&
    obj.every((col: unknown) => Array.isArray(col) && col.every(isWidgetType))
  );
}

const darkPreference = () => {
  if (
    localStorage.FRTheme === "dark" ||
    (!("FRTheme" in localStorage) && window.matchMedia("(prefers-color-scheme: dark)").matches)
  ) {
    return true;
  }
  return false;
};

export {
  wTypes,
  wColors,
  darkPreference,
  type HandleStateChangeType,
  type WidgetType,
  type Command,
  type HandleCommandType,
  type WidgetList,
  isWidgetList,
  isRecord
};
