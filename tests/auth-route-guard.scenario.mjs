import { fixtureUser, makeBrowserToken } from "./browser-auth.mjs";

export const runAuthRouteScenario = async ({
  send,
  evaluate,
  until,
  pause,
  check,
  intercept,
}) => {
  const origin = "http://127.0.0.1:5189";
  const target = "/med-view?view=cases#results";
  const loginPath = 'location.pathname === "/login"';
  const authenticatedShell = `document.querySelector('button[aria-label="Открыть меню пользователя"]')`;
  const profileLoading = `document.querySelector('[aria-label="Восстановление сессии"]')`;
  const loginForm = 'document.querySelector("input[autocomplete=username]")';
  const workspace = `document.querySelector('section[aria-label="Рабочее пространство MedView"]')`;
  const token = makeBrowserToken();
  let holdProfile = false;
  let profileRequest;
  const requests = [];

  const respond = (requestId, data, status = 200) =>
    send("Fetch.fulfillRequest", {
      requestId,
      responseCode: status,
      responseHeaders: [{ name: "Content-Type", value: "application/json;charset=utf-8" }],
      body: Buffer.from(JSON.stringify(data)).toString("base64"),
    });

  intercept(async ({ requestId, request }) => {
    const { pathname } = new URL(request.url);
    if (!pathname.startsWith("/api/")) {
      await send("Fetch.continueRequest", { requestId });
      return;
    }
    requests.push(pathname);
    if (pathname === "/api/identity/auth/login") {
      await respond(requestId, { tokenType: "Bearer", accessToken: token });
    } else if (pathname === "/api/identity/users/me") {
      const bearer = Object.entries(request.headers).find(([key]) => key.toLowerCase() === "authorization")?.[1];
      if (holdProfile) profileRequest = { requestId, bearer };
      else await respond(requestId, fixtureUser);
    } else if (pathname === "/api/session-expired-test") {
      await respond(requestId, { title: "Сессия завершена" }, 401);
    } else {
      await respond(requestId, []);
    }
  });

  await send("Fetch.enable", { patterns: [{ urlPattern: "*/api/*" }] });
  const navigate = (path) => send("Page.navigate", { url: origin + path });
  const setToken = (value) =>
    evaluate(`sessionStorage.setItem("accessToken", ${JSON.stringify(value)})`);
  const expectedReturn = (path) =>
    `${loginPath} && ${loginForm} && new URLSearchParams(location.search).get("returnTo") === ${JSON.stringify(path)}`;

  for (const path of [
    "/", "/rcontrol", "/health-track", "/admin", "/admin/users",
    "/admin/roles", "/admin/permissions", "/admin?demoWorkspace=1", target,
  ]) {
    await navigate(path);
    await until(expectedReturn(path));
    check("guest is redirected from " + path, await evaluate(`!${authenticatedShell} && !document.querySelector("iframe")`));
  }
  check("guest access launches no API requests", requests.length === 0);

  holdProfile = true;
  await evaluate(`(() => {
    const form = document.querySelector("form");
    for (const input of form.querySelectorAll("input")) {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, "browser-test");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
    form.requestSubmit();
  })()`);
  await until(`location.pathname === "/med-view" && ${profileLoading}`);
  for (let i = 0; !profileRequest && i < 100; i++) await pause(50);
  check("profile verification runs before mounting the protected workspace",
    profileRequest?.bearer === "Bearer " + token && await evaluate(`!${workspace}`));
  holdProfile = false;
  await respond(profileRequest.requestId, fixtureUser);
  await until(workspace);
  check("sign in returns to the exact requested URL",
    await evaluate(`location.pathname + location.search + location.hash === ${JSON.stringify(target)}`));

  profileRequest = undefined;
  holdProfile = true;
  await send("Page.reload");
  await until(profileLoading);
  for (let i = 0; !profileRequest && i < 100; i++) await pause(50);
  check("reload revalidates the saved session before displaying content",
    profileRequest?.bearer === "Bearer " + token && await evaluate(`!${workspace}`));
  holdProfile = false;
  await respond(profileRequest.requestId, fixtureUser);
  await until(workspace);
  await navigate("/rcontrol");
  await until(`location.pathname === "/rcontrol" && ${authenticatedShell}`);
  await navigate("/health-track");
  await until(`location.pathname === "/health-track" && ${authenticatedShell}`);
  await navigate("/admin/roles");
  await until('location.pathname === "/admin/roles" && document.body.textContent.includes("Нет доступа")');
  check("authentication grants general routes and admin retains permission checks",
    await evaluate(`Boolean(${authenticatedShell})`));

  await navigate("/login?returnTo=" + encodeURIComponent("/folder/..//example.com"));
  await until('location.pathname === "/"');
  check("returnTo cannot redirect to another origin", await evaluate(`location.origin === ${JSON.stringify(origin)}`));

  await navigate(target);
  await until(workspace);
  await evaluate(`(async () => {
    const { default: apiClient } = await import('/src/shared/api/client/apiClient.ts');
    await apiClient.get("/session-expired-test").catch(() => {});
  })()`);
  await until(expectedReturn(target));
  check("HTTP 401 clears the session and preserves path, query and hash",
    await evaluate('sessionStorage.getItem("accessToken") === null'));

  const beforeExpired = requests.length;
  await setToken(makeBrowserToken({ exp: Math.floor(Date.now() / 1000) - 30 }));
  await navigate("/rcontrol");
  await until(expectedReturn("/rcontrol"));
  check("an expired stored token is cleared before a profile request",
    requests.length === beforeExpired && await evaluate('sessionStorage.getItem("accessToken") === null'));

  await setToken(makeBrowserToken({ exp: Math.floor(Date.now() / 1000) + 4 }));
  await navigate(target);
  await until(workspace);
  await until(expectedReturn(target));
  check("a session that expires while browsing returns to login",
    await evaluate('sessionStorage.getItem("accessToken") === null'));
};
