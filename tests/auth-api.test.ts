import { describe, it, expect } from "vitest";
import { POST as registerPOST } from "@/app/api/auth/register/route";
import { POST as loginPOST } from "@/app/api/auth/login/route";
import { POST as logoutPOST } from "@/app/api/auth/logout/route";
import { GET as meGET } from "@/app/api/auth/me/route";
import { PATCH as statePATCH } from "@/app/api/account/state/route";
import { SESSION_COOKIE_NAME } from "@/lib/auth";

function extractSessionCookie(res: Response): string {
  const setCookie = res.headers.get("set-cookie") ?? "";
  const match = setCookie.match(new RegExp(`${SESSION_COOKIE_NAME}=([^;]+)`));
  return match ? `${SESSION_COOKIE_NAME}=${match[1]}` : "";
}

describe("Auth & Account API routes", () => {
  const uniqueEmail = `amina.${Date.now()}@hw.ac.ae`;
  const password = "DubaiPassword2026!";

  it("registers a .ac.ae student with isVerifiedStudent=true, omits passwordHash, and sets cookie", async () => {
    const req = new Request("http://localhost/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Amina Al Mansoori",
        email: uniqueEmail,
        password,
        role: "student",
      }),
    });

    const res = await registerPOST(req);
    expect(res.status).toBe(201);

    const setCookie = res.headers.get("set-cookie");
    expect(setCookie).toBeTruthy();
    expect(setCookie).toContain(`${SESSION_COOKIE_NAME}=`);
    expect(setCookie?.toLowerCase()).toContain("httponly");

    const data = await res.json();
    expect(data.user).toBeDefined();
    expect(data.user.email).toBe(uniqueEmail);
    expect(data.user.isVerifiedStudent).toBe(true);
    expect(data.user.role).toBe("student");
    expect("passwordHash" in data.user).toBe(false);
    expect(JSON.stringify(data)).not.toContain("passwordHash");
  });

  it("rejects invalid registration input with 400", async () => {
    const req = new Request("http://localhost/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "",
        email: "not-an-email",
        password: "short",
        role: "student",
      }),
    });

    const res = await registerPOST(req);
    expect(res.status).toBe(400);
  });

  it("rejects duplicate email registration with 409", async () => {
    const req = new Request("http://localhost/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Amina Duplicate",
        email: uniqueEmail,
        password,
        role: "student",
      }),
    });

    const res = await registerPOST(req);
    expect(res.status).toBe(409);
  });

  it("allows unified registration without specifying a role and defaults to student", async () => {
    const unifiedEmail = `unified.${Date.now()}@gmail.com`;
    const req = new Request("http://localhost/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Samya Unified",
        email: unifiedEmail,
        password,
      }),
    });

    const res = await registerPOST(req);
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.user.email).toBe(unifiedEmail);
    expect(data.user.role).toBe("student");
    expect(data.user.isVerifiedStudent).toBe(false);
  });

  it("rejects wrong password login with 401", async () => {
    const req = new Request("http://localhost/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: uniqueEmail,
        password: "WrongPassword999!",
      }),
    });

    const res = await loginPOST(req);
    expect(res.status).toBe(401);
  });

  it("rejects unauthenticated PATCH /api/account/state with 401", async () => {
    const req = new Request("http://localhost/api/account/state", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        savedListingIds: [],
        savedDealIds: [],
        lifestyleProfile: {
          name: "Anon",
          sleepSchedule: "Balanced",
          cleanliness: 4,
          noiseLevel: "Quiet",
          smoking: false,
          petsOk: false,
          budgetMaxAed: 3200,
          preferredArea: "JLT",
          interests: [],
        },
      }),
    });

    const res = await statePATCH(req);
    expect(res.status).toBe(401);
  });

  it("logs in, reads /api/auth/me, persists state via PATCH /api/account/state, and invalidates session on logout", async () => {
    // 1. Valid login
    const loginReq = new Request("http://localhost/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: uniqueEmail, password }),
    });
    const loginRes = await loginPOST(loginReq);
    expect(loginRes.status).toBe(200);
    const loginData = await loginRes.json();
    expect(loginData.user.email).toBe(uniqueEmail);
    expect("passwordHash" in loginData.user).toBe(false);

    const cookieHeader = extractSessionCookie(loginRes);
    expect(cookieHeader).toContain(`${SESSION_COOKIE_NAME}=`);

    // 2. /api/auth/me returns authenticated user
    const meReq = new Request("http://localhost/api/auth/me", {
      headers: { Cookie: cookieHeader },
    });
    const meRes = await meGET(meReq);
    expect(meRes.status).toBe(200);
    const meData = await meRes.json();
    expect(meData.user?.email).toBe(uniqueEmail);

    // 3. PATCH /api/account/state persists state
    const nextState = {
      savedListingIds: ["dubai-jlt-cluster-d-studio", "dubai-marina-west-room"],
      savedDealIds: ["deal-carrefour-student"],
      lifestyleProfile: {
        name: "Amina Al Mansoori",
        sleepSchedule: "Early Bird",
        cleanliness: 5,
        noiseLevel: "Quiet",
        smoking: false,
        petsOk: true,
        budgetMaxAed: 3800,
        preferredArea: "Dubai Marina",
        interests: ["Running", "Specialty Coffee"],
      },
    };
    const patchReq = new Request("http://localhost/api/account/state", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      body: JSON.stringify(nextState),
    });
    const patchRes = await statePATCH(patchReq);
    expect(patchRes.status).toBe(200);

    // Verify /api/auth/me returns the persisted state
    const meAfterPatchRes = await meGET(
      new Request("http://localhost/api/auth/me", {
        headers: { Cookie: cookieHeader },
      })
    );
    const meAfterPatch = await meAfterPatchRes.json();
    expect(meAfterPatch.state.savedListingIds).toEqual(nextState.savedListingIds);
    expect(meAfterPatch.state.lifestyleProfile.preferredArea).toBe("Dubai Marina");

    // 4. Logout invalidates session
    const logoutReq = new Request("http://localhost/api/auth/logout", {
      method: "POST",
      headers: { Cookie: cookieHeader },
    });
    const logoutRes = await logoutPOST(logoutReq);
    expect(logoutRes.status).toBe(200);

    // Subsequent /api/auth/me with old cookie returns user: null
    const meAfterLogoutRes = await meGET(
      new Request("http://localhost/api/auth/me", {
        headers: { Cookie: cookieHeader },
      })
    );
    expect(meAfterLogoutRes.status).toBe(200);
    const meAfterLogout = await meAfterLogoutRes.json();
    expect(meAfterLogout.user).toBeNull();
    expect(meAfterLogout.state).toBeNull();
  });
});
