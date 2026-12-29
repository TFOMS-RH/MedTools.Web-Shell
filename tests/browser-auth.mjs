export const makeBrowserToken = (claims = {}) => {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  return `${encode({ typ: "JWT", alg: "HS256" })}.${encode({
    exp: Math.floor(Date.now() / 1000) + 3600,
    ...claims,
  })}.test-signature`;
};

export const fixtureUser = {
  id: "browser-test-user",
  organizationId: "browser-test-organization",
  userName: "browser.test",
  firstName: "Тестовый",
  lastName: "Пользователь",
  middleName: null,
  contactPhone: null,
  email: null,
  birthDate: null,
};

export const seedBrowserSession = (send) =>
  send("Page.addScriptToEvaluateOnNewDocument", {
    source: `if (window === window.top && location.protocol.startsWith("http")) {
      sessionStorage.setItem("accessToken", ${JSON.stringify(makeBrowserToken())});
    }`,
  });

export const fulfillBrowserProfile = (send, { request, requestId }) => {
  if (new URL(request.url).pathname !== "/api/identity/users/me") return;

  return send("Fetch.fulfillRequest", {
    requestId,
    responseCode: 200,
    responseHeaders: [{ name: "Content-Type", value: "application/json;charset=utf-8" }],
    body: Buffer.from(JSON.stringify(fixtureUser)).toString("base64"),
  });
};
