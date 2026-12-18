import React from "react";
import * as freshRss from "../freshrss";
import type { HandleStateChangeType } from "./interfaces";
import { faSun, faMoon, faFileExport, faSquarePlus, faRightFromBracket } from "./icons";

interface CustomButtonProps {
  onClick: React.MouseEventHandler<HTMLElement>;
  icon: React.JSX.Element;
  text: string;
  tooltip: string;
}

function Button({ onClick, icon, text, tooltip }: CustomButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={tooltip}
      className="btn-primary inline-block px-2 text-xs leading-tight font-medium lg:px-5"
    >
      <div className="faIcon pr-1 lg:pr-2">{icon}</div>
      {text}
    </button>
  );
}

interface TopbarProp {
  handleLogin: HandleStateChangeType;
  isLoggedIn: boolean;
  setAddWidget: HandleStateChangeType;
  setExpImp: HandleStateChangeType;
  toggleDark: () => void;
}

export default function Topbar({
  handleLogin,
  isLoggedIn,
  setAddWidget,
  setExpImp,
  toggleDark
}: TopbarProp) {
  const base = freshRss.getBase();
  return (
    <div className="flex bg-slate-700 px-2 py-1 text-white shadow-xs lg:px-4 lg:py-2 dark:text-gray-200 dark:shadow-slate-700">
      <h1 className="grow align-text-bottom text-xl">
        {isLoggedIn && base && (
          <a
            href={base.substring(0, base.length - 16)}
            title="Open FreshRSS"
            target="_blank"
            rel="noreferrer"
          >
            FreshRSS Portal
          </a>
        )}
        {!isLoggedIn && <div>FreshRSS Portal</div>}
      </h1>
      <button
        type="button"
        title="Toggle Dark mode"
        onClick={toggleDark}
        className="btn-primary px-2 leading-tight lg:px-5"
      >
        <div className="dark:hidden">{faMoon}</div>
        <div className="hidden dark:inline-block">{faSun}</div>
      </button>
      {isLoggedIn && (
        <Button
          onClick={() => setAddWidget(true)}
          icon={faSquarePlus}
          text="Add Widget"
          tooltip="Create a new widget"
        />
      )}
      <Button
        onClick={() => setExpImp(true)}
        icon={faFileExport}
        text="Export"
        tooltip="Export or import configuration"
      />
      {isLoggedIn && (
        <Button
          onClick={() => {
            freshRss
              .logout()
              .then((resp) => {
                if (resp) {
                  handleLogin(false);
                }
              })
              .catch((error) => {
                console.error("logout error", error);
              });
          }}
          icon={faRightFromBracket}
          tooltip="Logout"
          text="Logout"
        />
      )}
    </div>
  );
}
