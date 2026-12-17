import React from "react";
import { isRecord, isWidgetList, WidgetList } from "./interfaces";

interface LocalStoragePerf {
  widgets?: WidgetList;
  session?: string;
  base?: string;
  theme?: string;
}

function isOptionalString(val: unknown): val is string | undefined {
  return val === undefined || typeof val === "string";
}

// Lenient on purpose: unknown keys are allowed and every field is optional.
function isLocalStoragePerf(val: unknown): val is LocalStoragePerf {
  if (!isRecord(val)) return false;
  const obj = val;
  return (
    (obj.widgets === undefined || isWidgetList(obj.widgets)) &&
    isOptionalString(obj.session) &&
    isOptionalString(obj.base) &&
    isOptionalString(obj.theme)
  );
}
interface ExpImpProps {
  isOpen: boolean;
  doReset: (arg0: boolean) => void;
}

export default function ExpImp({ isOpen, doReset }: ExpImpProps) {
  const ref = React.useRef<HTMLDialogElement>(null);

  React.useEffect(() => {
    const dialog = ref.current;
    if (!dialog) {
      return;
    }
    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);
  const localData: LocalStoragePerf = {};
  let ld = localStorage.getItem("FRWidgets");
  if (ld) {
    try {
      const widgets: unknown = JSON.parse(ld);
      if (isWidgetList(widgets)) {
        localData.widgets = widgets;
      }
    } catch {
      // Corrupt stored widgets are left out of the export.
    }
  }
  ld = localStorage.getItem("FRSession");
  if (ld) {
    localData.session = ld;
  }
  ld = localStorage.getItem("FRHost");
  if (ld) {
    localData.base = ld;
  }
  ld = localStorage.getItem("FRTheme");
  if (ld) {
    localData.theme = ld;
  }

  const handleSubmit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const jsontxt = data.get("jsontxt");
    if (typeof jsontxt !== "string") return;
    try {
      const jsonv: unknown = JSON.parse(jsontxt);
      if (!isLocalStoragePerf(jsonv)) {
        alert("Invalid data");
        return;
      }
      if (jsonv.widgets) {
        localStorage.setItem("FRWidgets", JSON.stringify(jsonv.widgets));
      }
      if (jsonv.session) {
        localStorage.setItem("FRSession", jsonv.session);
      }
      if (jsonv.base) {
        localStorage.setItem("FRHost", jsonv.base);
      }
      if (jsonv.theme) {
        localStorage.setItem("FRTheme", jsonv.theme);
      }
      doReset(true);
    } catch (e) {
      if (e instanceof SyntaxError) {
        alert("Invalid JSON");
      }
    }
  };
  return (
    <dialog
      ref={ref}
      onClick={(event: React.MouseEvent<HTMLDialogElement>) => {
        if (event.target === ref.current) doReset(false);
      }}
      onClose={() => doReset(false)}
      className="mx-auto mt-20 w-4/5 rounded-xl border border-gray-800 bg-white p-4 shadow-lg backdrop:bg-neutral-400/50 md:w-3/5 lg:w-1/2 dark:bg-gray-600 dark:shadow-slate-700"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <h4 className="text-lg dark:text-gray-200">Export and import</h4>
        <textarea
          name="jsontxt"
          className="input-primary block h-60 w-full px-3 py-1.5"
          defaultValue={JSON.stringify(localData)}
        />
        <div className="text-right">
          <button
            className="btn-primary w-full bg-blue-800 px-7 py-3 text-sm leading-snug text-slate-200"
            type="submit"
          >
            Import
          </button>
        </div>
      </form>
    </dialog>
  );
}
