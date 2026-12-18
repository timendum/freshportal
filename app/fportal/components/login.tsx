import React from "react";
import * as freshRss from "../freshrss";
import { type HandleStateChangeType } from "./interfaces";

interface LoginFormProps {
  handleLogin: HandleStateChangeType;
}

export default function LoginForm({ handleLogin }: LoginFormProps) {
  const [loginError, setLoginError] = React.useState<string | undefined>(undefined);
  const [loading, setLoading] = React.useState(false);
  const [defaultHost] = React.useState(() => {
    const saved = localStorage.getItem("FRHost");
    if (saved && saved.startsWith("http")) {
      return saved.replace(/\/api.+$/, "/");
    }
    return `${document.location.protocol}//${document.location.hostname}:${document.location.port}/`;
  });
  const handleSubmit = (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    const data = new FormData(event.currentTarget);
    const location = data.get("location");
    const user = data.get("user");
    const password = data.get("password");
    if (typeof user !== "string" || typeof location !== "string" || typeof password !== "string") {
      setLoginError("Fill all fields");
      setLoading(false);
      return;
    }
    const apiLocation = location.replace(/\/+$/, "").trim();
    freshRss.setBase(`${apiLocation}/api/greader.php/`);
    setLoginError(undefined);
    freshRss
      .login(user.trim(), password.trim())
      .then((result) => {
        console.debug("login", result);
        if (result) {
          handleLogin(true);
        } else {
          setLoginError("Error during login, check console.");
          setLoading(false);
        }
      })
      .catch((error) => {
        setLoginError("Error during login, check console.");
        console.log(error);
        setLoading(false);
      });
  };
  return (
    <div className="min-h-screen p-6 dark:bg-black">
      <div className="mx-auto w-1/2">
        <form onSubmit={handleSubmit}>
          <div className="block rounded-lg bg-white p-4 shadow-lg dark:bg-gray-600 dark:shadow-slate-700">
            <h2 className="mb-5 ml-1 text-lg dark:text-gray-200">Login</h2>
            <div className="mb-6">
              <input
                type="text"
                className="input-primary block w-full bg-clip-padding px-4 py-2 text-xl"
                placeholder="Username"
                name="user"
                autoComplete="username"
              />
            </div>
            <div className="mb-6">
              <input
                type="password"
                className="input-primary block w-full bg-clip-padding px-4 py-2 text-xl"
                placeholder="API Password"
                name="password"
                autoComplete="current-password"
              />
            </div>
            <div className="mb-6">
              <input
                className="input-primary block w-full bg-clip-padding px-4 py-2 text-xl"
                placeholder="FreshRSS URL"
                name="location"
                defaultValue={defaultHost}
              />
            </div>{" "}
            {!!loginError && (
              <div role="alert">
                <div className="rounded bg-red-500 px-4 py-2 font-bold text-white">
                  {loginError}
                </div>
              </div>
            )}
            <button
              type="submit"
              className="btn-primary w-full bg-blue-800 px-7 py-3 text-sm leading-snug font-medium text-slate-200"
              disabled={loading}
            >
              Sign In
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
