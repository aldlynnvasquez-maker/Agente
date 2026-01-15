from datetime import date
import pandas as pd
from math import exp

# ============================================================
# FUNCIÓN: días sin practicar
# ============================================================
def _dias_sin_practicar(ultima_practica):
    if pd.isna(ultima_practica):
        return 999
    try:
        return (date.today() - ultima_practica.date()).days
    except:
        return 0


# ============================================================
# FUNCIÓN: PROBABILIDAD DE OLVIDO (sigmoide)
# ============================================================
def prob_olvido(score: float) -> float:
    """
    Score alto = mayor riesgo de olvido.
    Se usa una sigmoide para convertir el score en probabilidad (0 a 1).
    """
    return 1 / (1 + exp(-0.1 * (score - 5)))


# ============================================================
# FUNCIÓN: SCORE ADAPTATIVO
# ============================================================
def calcular_score_row(row: pd.Series) -> float:
    aciertos = row.get("aciertos", 0) or 0
    errores = row.get("errores", 0) or 0
    repeticiones = row.get("repeticiones", 0) or 0
    dificultad = row.get("dificultad_estimada", 0) or 0
    tiempo = row.get("tiempo_respuesta", 0) or 0
    ultima_practica = row.get("ultima_practica", None)

    # días sin practicar
    dias = _dias_sin_practicar(ultima_practica)

    # NUEVOS PESOS
    w_err = 2.5
    w_aciertos = -0.8
    w_dif = 1.2
    w_dias = 0.4
    w_rep = -0.2
    w_tiempo = 0.5

    score = (
        w_err * errores +
        w_aciertos * aciertos +
        w_rep * repeticiones +
        w_dias * dias +
        w_dif * dificultad +
        w_tiempo * tiempo
    )

    # Penalización adicional si la última fue incorrecta
    if row.get("ultima_correcta") is False:
        score += 2.0

    return float(score)


# ============================================================
# CLASIFICACIÓN DE SEÑAS
# ============================================================
def clasificar_sena(row: pd.Series) -> str:
    aciertos = row.get("aciertos", 0)
    errores = row.get("errores", 0)
    ultima_correcta = row.get("ultima_correcta", None)

    if aciertos == 0 and errores == 0:
        return "nueva"

    if errores > aciertos or ultima_correcta is False:
        return "refuerzo"

    if aciertos >= 2 * max(1, errores):
        return "dominada"

    return "normal"


# ============================================================
# NIVEL GLOBAL DE DIFICULTAD DEL USUARIO
# ============================================================
def calcular_nivel_dificultad_global(df_prog: pd.DataFrame) -> int:
    total_aciertos = df_prog["aciertos"].sum()
    total_errores = df_prog["errores"].sum()
    total = total_aciertos + total_errores

    if total == 0:
        return 1

    accuracy = total_aciertos / total

    if accuracy > 0.80:
        return 3
    if accuracy > 0.40:
        return 2
    return 1


# ============================================================
# GENERAR PLAN PROFESIONAL ADAPTATIVO
# ============================================================
def generar_plan_profesional(df_prog: pd.DataFrame, df_senas: pd.DataFrame, tam_plan: int = 5):

    # ------------------------------------------------------------
    # CASO 1: USUARIO NUEVO
    # ------------------------------------------------------------
    if df_prog.empty:
        df_senas = df_senas.copy()

        saludos = df_senas[df_senas["categoria"] == "saludos"].head(2)
        basicos = df_senas[df_senas["categoria"] == "conceptos_basicos"].head(1)
        acciones = df_senas[df_senas["categoria"] == "acciones"].head(1)
        personas = df_senas[df_senas["categoria"] == "personas"].head(1)

        plan = pd.concat([saludos, basicos, acciones, personas]).drop_duplicates("id")

        if len(plan) < tam_plan:
            faltantes = df_senas[~df_senas["id"].isin(plan["id"])].head(tam_plan - len(plan))
            plan = pd.concat([plan, faltantes])

        plan = plan.head(tam_plan).copy()
        plan["tipo_seleccion"] = "inicio"

        # Conversión segura a lista (incluye descripcion si existe)
        columns = ["id", "palabra", "categoria", "video_url", "tipo_seleccion"]
        if "descripcion" in plan.columns:
            columns.insert(4, "descripcion")

        plan_list = plan[columns].to_dict(orient="records")

        return plan_list, {
            "nivel_dificultad": 1,
            "tamaño_plan": len(plan_list),
            "motivo": "usuario_nuevo"
        }

    # ------------------------------------------------------------
    # CASO 2: USUARIO CON PROGRESO
    # ------------------------------------------------------------
    df_senas = df_senas.copy()

    merged = df_senas.merge(
        df_prog,
        how="left",
        left_on="id",
        right_on="sena_id",
        suffixes=("", "_prog"),
    )

    # Relleno seguro
    numeric_fill = {
        "aciertos": 0,
        "errores": 0,
        "repeticiones": 0,
        "dificultad_estimada": 0,
        "tiempo_respuesta": 0,
    }
    merged = merged.fillna(value=numeric_fill)

    if "ultima_correcta" in merged.columns:
        merged["ultima_correcta"] = merged["ultima_correcta"].fillna(pd.NA)

    # Score
    merged["score"] = merged.apply(calcular_score_row, axis=1)

    # Probabilidad de olvido
    merged["prob_olvido"] = merged["score"].apply(prob_olvido)

    # Clasificación
    merged["tipo"] = merged.apply(clasificar_sena, axis=1)

    # Dificultad global
    nivel_global = calcular_nivel_dificultad_global(df_prog)

    # Rendimiento global
    total_aciertos = df_prog["aciertos"].sum()
    total_errores = df_prog["errores"].sum()
    totales = total_aciertos + total_errores
    retencion = (total_aciertos / totales) if totales > 0 else 1.0

    # ------------------------------------------------------------
    # AGENTE AUTÓNOMO — Ajustar tamaño del plan
    # ------------------------------------------------------------
    if retencion < 0.40:
        tam_plan = 3
        motivo = "retencion_baja_plan_ligero"
    elif retencion > 0.80:
        tam_plan = 6
        motivo = "retencion_alta_plan_extendido"
    else:
        tam_plan = 5
        motivo = "retencion_media_plan_estandar"

    # ------------------------------------------------------------
    # SELECCIÓN INTELIGENTE FINAL
    # ------------------------------------------------------------
    plan_rows = []

    # 1) Señales en riesgo de olvido
    alto_olvido = merged[merged["prob_olvido"] > 0.6]
    plan_rows.append(alto_olvido.head(2))

    # 2) Refuerzo tradicional
    refuerzo = merged[merged["tipo"] == "refuerzo"].sort_values("score", ascending=False)
    plan_rows.append(refuerzo.head(1))

    # 3) Señales nuevas
    nuevas = merged[merged["tipo"] == "nueva"].head(1)
    plan_rows.append(nuevas)

    # IDs incluidos (manejo seguro de DataFrames vacíos)
    non_empty_rows = [r for r in plan_rows if not r.empty]
    ya_ids = pd.concat(non_empty_rows)["id"] if non_empty_rows else pd.Series(dtype="int64")

    # 4) Relleno por score
    restantes = merged[~merged["id"].isin(ya_ids)].sort_values("score", ascending=False)
    plan_rows.append(restantes.head(tam_plan - len(ya_ids)))

    # Plan final
    plan = pd.concat(plan_rows).drop_duplicates("id").head(tam_plan).copy()
    plan["tipo_seleccion"] = plan["tipo"]

    # Conversión segura a lista (incluye descripcion si existe)
    columns = ["id", "palabra", "categoria", "video_url", "tipo_seleccion"]
    if "descripcion" in plan.columns:
        columns.insert(4, "descripcion")

    plan_list = plan[columns].to_dict(orient="records")

    meta = {
        "nivel_dificultad": int(nivel_global),
        "tamaño_plan": int(tam_plan),
        "retencion": float(retencion),
        "motivo": motivo
    }

    return plan_list, meta