/** EM-12 · Perfil de organización. Un test por criterio de docs/backlog.md. */
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";
import type { Database } from "../src/types/supabase";
import {
  CONTRASENA,
  USUARIOS,
  iniciarSesion,
  registrarOrganizacion,
  requiereSupabase,
  sinScrollHorizontal,
} from "./utils";

test.beforeEach(requiereSupabase);

const RUTA = "/organizacion/perfil";
const guardar = (page: Page) => page.getByRole("button", { name: "Guardar perfil" }).click();
const compromiso = (page: Page) => page.getByRole("checkbox", { name: /^Me comprometo a usar los datos/ });

test("Dada una organización recién registrada, entonces ve el aviso de pendiente", async ({ page }) => {
  await registrarOrganizacion(page, "Fundación Ejemplo Nueva");
  await page.goto(RUTA);

  await expect(page.getByRole("heading", { level: 1, name: "Mi organización" })).toBeVisible();
  await expect(page.getByText("Cuenta pendiente de verificación")).toBeVisible();
  // El nombre del registro ya viene escrito y la casilla del compromiso, desmarcada.
  await expect(page.getByRole("textbox", { name: "Nombre", exact: true })).toHaveValue("Fundación Ejemplo Nueva");
  await expect(compromiso(page)).not.toBeChecked();

  // Completa y guarda: sigue pendiente hasta que el admin la verifique.
  await page.getByRole("radio", { name: "ONG" }).check();
  await compromiso(page).check();
  await guardar(page);
  await expect(page.getByText("Perfil guardado.")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Cuenta pendiente de verificación")).toBeVisible();
  await expect(page.getByRole("radio", { name: "ONG" })).toBeChecked();
  await expect(compromiso(page)).toBeChecked();
  await sinScrollHorizontal(page);
});

test("Si escribe un RUC, debe tener 11 dígitos", async ({ page }) => {
  await registrarOrganizacion(page);
  await page.goto(RUTA);
  await page.getByRole("radio", { name: "Empresa" }).check();
  await compromiso(page).check();

  const ruc = page.getByRole("textbox", { name: "RUC (opcional)" });
  await expect(ruc).toHaveAttribute("inputmode", "numeric");
  await ruc.fill("2012345678");
  await guardar(page);
  await expect(page.getByText("El RUC tiene 11 dígitos.")).toBeVisible();
  await expect(ruc).toBeFocused();
  await expect(ruc).toHaveAttribute("aria-invalid", "true");

  await ruc.fill("20123456789");
  await guardar(page);
  await expect(page.getByText("Perfil guardado.")).toBeVisible();
  await expect(page.getByText("El RUC tiene 11 dígitos.")).toHaveCount(0);
});

test("Sin marcar el compromiso de uso de datos, no se puede guardar el perfil", async ({ page }) => {
  await registrarOrganizacion(page);
  await page.goto(RUTA);
  await page.getByRole("radio", { name: "ONG" }).check();
  await guardar(page);

  await expect(page.getByText("Para guardar tu perfil, acepta el compromiso de uso de datos.")).toBeVisible();
  await expect(compromiso(page)).toBeFocused();
  await expect(page.getByText("Perfil guardado.")).toHaveCount(0);

  // Al recargar sigue sin perfil: no se guardó nada.
  await page.reload();
  await expect(page.getByRole("radio", { name: "ONG" })).not.toBeChecked();
});

test("Una organización no puede marcarse a sí misma como verificada (lo comprueba la RLS de EM-2)", async () => {
  const supabase = createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false } },
  );
  const { data, error } = await supabase.auth.signInWithPassword({
    email: USUARIOS.organizacionPendiente,
    password: CONTRASENA,
  });
  expect(error).toBeNull();

  // La columna `verificada` no tiene permiso de UPDATE para el navegador (42501).
  const intento = await supabase.from("organizaciones").update({ verificada: true }).eq("id", data.user!.id);
  expect(intento.error?.code).toBe("42501");
  const { data: fila } = await supabase.from("organizaciones").select("verificada").eq("id", data.user!.id).single();
  expect(fila?.verificada).toBe(false);
});

test("una organización verificada lo ve en su perfil", async ({ page }) => {
  await iniciarSesion(page, "organizacion");
  await page.goto(RUTA);
  await expect(page.getByText("Organización verificada")).toBeVisible();
  await expect(page.getByText("Cuenta pendiente de verificación")).toHaveCount(0);
});
