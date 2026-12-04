/** EM-33 · Mi cuenta: nombre y contraseña. Un test por criterio de docs/backlog.md. */
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";
import {
  CONTRASENA,
  registrarEstudiante,
  registrarOrganizacion,
  requiereSupabase,
  sinScrollHorizontal,
} from "./utils";

test.beforeEach(requiereSupabase);

const PERFIL = { estudiante: "/estudiante/perfil", organizacion: "/organizacion/perfil" } as const;
const NUEVA = "OtraClave456!";

const nombre = (page: Page) => page.getByRole("textbox", { name: "Nombre y apellidos" });

/** ¿Esa contraseña abre sesión? Se prueba directo contra Supabase, sin tocar la sesión del navegador. */
async function entraCon(email: string, password: string) {
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  return !error;
}

async function cambiarContrasena(page: Page, actual: string, nueva: string) {
  await page.getByLabel("Contraseña actual", { exact: true }).fill(actual);
  await page.getByLabel("Contraseña nueva", { exact: true }).fill(nueva);
  await page.getByLabel("Repite la contraseña nueva", { exact: true }).fill(nueva);
  await page.getByRole("button", { name: "Cambiar contraseña" }).click();
}

test("Dado un estudiante o una organización, cuando cambia su nombre y guarda, entonces lo ve actualizado al volver a entrar", async ({
  page,
}) => {
  for (const rol of ["estudiante", "organizacion"] as const) {
    await page.context().clearCookies();
    if (rol === "estudiante") await registrarEstudiante(page);
    else await registrarOrganizacion(page);
    await page.goto(PERFIL[rol]);

    await nombre(page).fill("  María   José Pérez Ejemplo ");
    await page.getByRole("button", { name: "Guardar nombre" }).click();
    await expect(page.getByText("Nombre guardado.")).toBeVisible();

    await page.reload();
    await expect(nombre(page), rol).toHaveValue("María José Pérez Ejemplo");
  }
});

test("Un nombre con números o símbolos no se guarda, y ve el motivo", async ({ page }) => {
  await registrarEstudiante(page);
  await page.goto(PERFIL.estudiante);

  await nombre(page).fill("Ana 123 Torres");
  await page.getByRole("button", { name: "Guardar nombre" }).click();
  await expect(page.getByText("Usa solo letras en tu nombre y apellidos.")).toBeVisible();

  await page.reload();
  await expect(nombre(page)).toHaveValue("Estudiante De Prueba");
});

test("Con la contraseña actual incorrecta, la contraseña no cambia y ve «La contraseña actual no es correcta»", async ({
  page,
}) => {
  const email = await registrarEstudiante(page);
  await page.goto(PERFIL.estudiante);

  await cambiarContrasena(page, "NoEsLaClave1", NUEVA);
  await expect(page.getByText("La contraseña actual no es correcta")).toBeVisible();
  expect(await entraCon(email, CONTRASENA), "la anterior sigue sirviendo").toBe(true);
  expect(await entraCon(email, NUEVA)).toBe(false);
});

test("Después de cambiarla, inicia sesión con la nueva y ya no con la anterior", async ({ page }) => {
  const email = await registrarEstudiante(page);
  await page.goto(PERFIL.estudiante);

  // El ojo muestra lo que se escribe, como en el registro.
  const actual = page.getByLabel("Contraseña actual", { exact: true });
  await page.getByRole("button", { name: "Mostrar contraseña actual" }).click();
  await expect(actual).toHaveAttribute("type", "text");

  await cambiarContrasena(page, CONTRASENA, NUEVA);
  await expect(page.getByText("Contraseña cambiada.")).toBeVisible();
  await expect(actual, "el formulario se vacía").toHaveValue("");

  // Por la pantalla de inicio de sesión: con la anterior no entra, con la nueva sí.
  await page.context().clearCookies();
  await page.goto("/login");
  await page.getByLabel("Correo", { exact: true }).fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(CONTRASENA);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page.getByText("Correo o contraseña incorrectos")).toBeVisible();
  await page.getByLabel("Contraseña", { exact: true }).fill(NUEVA);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page).toHaveURL(/\/estudiante\//);
});

test("Se puede usar a 360 px", async ({ page }) => {
  await registrarEstudiante(page);
  await page.goto(PERFIL.estudiante);
  await expect(page.getByRole("heading", { name: "Mi cuenta" })).toBeVisible();
  for (const boton of ["Guardar nombre", "Cambiar contraseña", "Mostrar contraseña nueva"]) {
    const caja = await page.getByRole("button", { name: boton }).boundingBox();
    expect(caja!.height, `${boton}: objetivo táctil de 44 px`).toBeGreaterThanOrEqual(44);
  }
  await sinScrollHorizontal(page);
});
