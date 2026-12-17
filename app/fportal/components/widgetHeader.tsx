import React from "react";
import type { HoverContextType } from "../HoverContext";
import { HoverContext } from "../HoverProvider";
import type { FullFeed } from "../freshrss";
import type { HandleCommandType } from "./interfaces";
import { faCaretUp, faCircleXmark, faGear, faUpDownLeftRight } from "./icons";

interface WidgetHeaderProp {
  feed: FullFeed;
  isCollapsed: boolean;
  handleCommand: HandleCommandType;
  handleRef: (element: Element | null) => void;
}

export default function WidgetHeader({
  feed,
  isCollapsed,
  handleCommand,
  handleRef
}: WidgetHeaderProp) {
  const { setHoveredComponent } = React.useContext<HoverContextType>(HoverContext);
  const ref = React.useRef<HTMLDivElement>(null);
  // Keep hoverableComponent stable: a changing identity re-runs the effect below,
  // whose cleanup would reset the hovered component (e.g. a WidgetLink) to null.
  const commandRef = React.useRef(handleCommand);
  React.useEffect(() => {
    commandRef.current = handleCommand;
  }, [handleCommand]);
  const hoverableComponent = React.useMemo(
    () => ({
      handleKeyboardEvent: (event: KeyboardEvent) => {
        if (event.key.toLowerCase() == "r") {
          commandRef.current({ name: "readAll", data: event.shiftKey ? undefined : "current" });
        } else if (event.key.toLowerCase() == "c") {
          commandRef.current({ name: "toggleCollapse" });
        }
      }
    }),
    []
  );

  React.useEffect(() => {
    if (ref.current?.matches(":hover")) {
      setHoveredComponent(hoverableComponent);
    }
    return () => {
      setHoveredComponent(null);
    };
  }, [hoverableComponent, setHoveredComponent]);
  return (
    <div
      className="flex md:px-1 dark:text-zinc-300"
      ref={ref}
      onMouseEnter={() => {
        setHoveredComponent(hoverableComponent);
      }}
      onMouseLeave={() => setHoveredComponent(null)}
    >
      <button
        type="button"
        className="btn-primary md:px-1 lg:px-1"
        title={isCollapsed ? "Expand" : "Collapse"}
        onClick={() => {
          handleCommand({ name: "toggleCollapse" });
        }}
      >
        <span
          className="inline-block transition-transform duration-200"
          style={{ transform: isCollapsed ? "rotate(180deg)" : undefined }}
        >
          {faCaretUp}
        </span>
      </button>
      <button
        type="button"
        disabled={feed.unread < 1}
        onClick={(e) => {
          handleCommand({ name: "readAll", data: e.ctrlKey ? "current" : undefined });
        }}
        className="btn-primary text-[1.1rem] md:px-1 lg:px-1"
        title={feed.unread > 0 ? "Mark all as read" : undefined}
      >
        {feed.unread}
      </button>
      <h4 className="grow text-lg md:px-1">
        {(() => {
          if (feed.htmlUrl) {
            return (
              <a href={feed.htmlUrl} target={`feed_${feed.id}`}>
                {feed.title}
              </a>
            );
          }
          if (feed.feeds?.length === 1) {
            return (
              <a href={feed.feeds[0].htmlUrl} target={`feed_{feed.id}`}>
                {feed.title}
              </a>
            );
          }

          return feed.title;
        })()}
      </h4>
      <button
        type="button"
        ref={handleRef}
        className="btn-primary cursor-move text-xs md:px-1 lg:px-1.5"
        title="Drag to move this widget"
      >
        {faUpDownLeftRight}
      </button>
      <button
        type="button"
        className="btn-primary text-xs md:px-1 lg:px-1.5"
        title="Configure this widget"
        onClick={() => {
          handleCommand({ name: "toggleConfiguring" });
        }}
      >
        {faGear}
      </button>
      <button
        type="button"
        title="Remove this widget"
        className="btn-primary text-xs md:px-1 lg:px-1.5"
        onClick={() => {
          handleCommand({ name: "remove" });
        }}
      >
        {faCircleXmark}
      </button>
    </div>
  );
}
