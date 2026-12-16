import { db, state, read, write, unwrap } from "./supabase-client.js";
import { t, tr } from "./i18n.js";
import { modal, legal, field, submit, esc, $, toast, action } from "./app.js";
async function hash(password, salt) {
  const bytes = (s) => new TextEncoder().encode(s);
  const key = await crypto.subtle.importKey(
    "raw",
    bytes(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  return Array.from(
    new Uint8Array(
      await crypto.subtle.deriveBits(
        {
          name: "PBKDF2",
          salt: bytes(salt),
          iterations: 600000,
          hash: "SHA-256",
        },
        key,
        256,
      ),
    ),
  ).join(".");
}
export function account(register = false) {
  if (state.user) {
    modal(
      `<h2>${t("Mi cuenta", "My account")}</h2><p>${esc(state.user.email)}</p><a class="primary" href="./#admin">${tr("admin")}</a> <button id="logout">${t("Cerrar sesión", "Sign out")}</button>`,
    );
    $("#logout").onclick = () =>
      action(async () => {
        if (db) unwrap(await db.auth.signOut());
        else write("session", null);
        location.replace("./#home");
        location.reload();
      });
    return;
  }
  const title = t("Iniciar sesión", "Sign in"),
    create = t("Crear cuenta", "Sign up");
  modal(`<h2>${register ? create : title}</h2><p>${db ? "Supabase" : t("Pruebas locales en este navegador. Usa una contraseña de prueba.", "Local preview in this browser. Use a test password.")}</p><form>
 ${register ? field("shop", t("Nombre de tienda", "Shop name")) : ""}
 ${field("email", tr("email"), "email")}
 ${field("password", t("Contraseña · mínimo 8 caracteres", "Password · 8 characters minimum"), "password", "", 'minlength="8"')}
 ${register ? legal() : ""}
 <button class="primary">${register ? create : title}</button></form><button class="link" id="switch">${register ? title : create}</button>`);
  $("#switch").onclick = () => account(!register);
  submit($("#modal form"), async ({ email, password, shop }) => {
    email = email.trim().toLowerCase();
    if (db) {
      const result = unwrap(
        register
          ? await db.auth.signUp({
              email,
              password,
              options: {
                data: { shop, consent: "2026-12-15" },
                emailRedirectTo: location.origin + location.pathname,
              },
            })
          : await db.auth.signInWithPassword({ email, password }),
      );
      if (!result.session) {
        account();
        return toast(
          t(
            "Confirma el correo antes de entrar",
            "Confirm your email before signing in",
          ),
        );
      }
    } else {
      const k = "account:" + email;
      let user = read(k, null);
      if (register) {
        if (user)
          throw Error(t("Correo registrado", "Email already registered"));
        const id = crypto.randomUUID();
        user = {
          email,
          id,
          user_metadata: { shop, consent: "2026-12-15" },
          digest: await hash(password, id),
        };
        write(k, user);
      } else if (!user || (await hash(password, user.id)) !== user.digest)
        throw Error(t("Datos incorrectos", "Invalid credentials"));
      write("session", {
        email,
        id: user.id,
        user_metadata: user.user_metadata,
      });
    }
    location.replace("./#admin");
    location.reload();
  });
}
