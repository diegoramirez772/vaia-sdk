// El mapa (espacio → módulos → componentes): que una plataforma pueda abrir
// cada parte de una app sin adivinar, y que un mapa mal hecho no pase.

import test from "node:test";
import assert from "node:assert/strict";
import { defineMap, validateMap, mapFor, embedPath, isEmbedded, defineCapability, toManifest, MAP_PATH } from "../dist/index.js";

const base = {
  espacio: { nombre: "Demo", entrada: "/" },
  modulos: [
    { id: "gente", nombre: "Reclutamiento", nombres: { organizacion: "Gente" }, componentes: [
      { id: "vacantes", nombre: "Vacantes", abrir: "/app?pieza=vacantes" },
      { id: "constancias", nombre: "Constancias", abrir: "/app?pieza=constancias", para: ["organizacion"] },
    ] },
    { id: "carreras", nombre: "Carreras", para: ["escuela"], componentes: [
      { id: "materias", nombre: "Materias", abrir: "/materias", forma: "pantalla" },
    ] },
  ],
};

test("un mapa bien hecho pasa y lleva su schema", () => {
  const m = defineMap(base);
  assert.equal(m.schema, "vaia.map/1");
  assert.deepEqual(validateMap(m), []);
});

test("rutas externas, ids repetidos y audiencias inventadas no pasan", () => {
  const malo = structuredClone(base);
  malo.modulos[0].componentes[0].abrir = "https://otro.com/x";
  malo.modulos[0].componentes[1].id = "vacantes";
  malo.modulos[1].para = ["marcianos"];
  const errores = validateMap({ ...malo, schema: "vaia.map/1" });
  assert.equal(errores.length, 3, errores.join("\n"));
  assert.throws(() => defineMap(malo));
  assert.ok(validateMap({ schema: "vaia.map/1", espacio: { nombre: "x", entrada: "//evil.com" }, modulos: [] }).length > 0);
});

test("cada audiencia ve lo suyo, con su nombre", () => {
  const m = defineMap(base);
  const empresa = mapFor(m, "empresa");
  assert.deepEqual(empresa.modulos.map(x => x.id), ["gente"]);
  assert.deepEqual(empresa.modulos[0].componentes.map(c => c.id), ["vacantes"]);
  const org = mapFor(m, "organizacion");
  assert.equal(org.modulos[0].nombre, "Gente");
  assert.equal(org.modulos[0].componentes.length, 2);
  assert.deepEqual(mapFor(m, "escuela").modulos.map(x => x.id), ["gente", "carreras"]);
});

test("embebido: se agrega y se reconoce el parámetro", () => {
  assert.equal(embedPath("/kinship?pieza=x"), "/kinship?pieza=x&vaia_embed=1");
  assert.equal(embedPath("/feed#arriba"), "/feed?vaia_embed=1#arriba");
  assert.ok(isEmbedded("?vaia_embed=1"));
  assert.ok(!isEmbedded("?pieza=x"));
});

test("defineCapability lleva el endpoint del mapa al manifest", () => {
  const cfg = defineCapability({ id: "mx.demo", name: "Demo", version: "1.0.0", target: "gandia", type: "app", sector: "educacion",
    surfaces: { text: { endpoint: "/api/x" } }, permissions: [], risk: "low", map: {} });
  assert.equal(toManifest(cfg).map_endpoint, MAP_PATH);
  assert.throws(() => defineCapability({ ...cfg, map: { endpoint: "https://x.com/m" } }));
});
