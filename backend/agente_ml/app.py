import sys
import json
from database import obtener_progreso_usuario, obtener_todas_senas
from model import generar_plan_profesional


def main():
    # Leer JSON enviado desde Node
    raw = sys.stdin.read()

    # Si llega vacío
    if not raw or raw.strip() == "":
        print(json.dumps({"error": "No se recibieron datos"}))
        return

    # Intentar parsear JSON
    try:
        data = json.loads(raw)
    except Exception as e:
        print(json.dumps({
            "error": "JSON inválido",
            "detalle": str(e)
        }))
        return

    # Extraer usuario_id
    usuario_id = (
        data.get("usuario_id")
        or data.get("usuario", {}).get("id")
    )

    if usuario_id is None:
        print(json.dumps({
            "error": "Falta usuario_id",
            "json_recibido": data
        }))
        return

    usuario_id = int(usuario_id)

    # -----------------------------------------------
    # OBTENER DATOS DESDE POSTGRESQL
    # -----------------------------------------------
    df_prog = obtener_progreso_usuario(usuario_id)
    df_senas = obtener_todas_senas()

    # -----------------------------------------------
    # GENERAR PLAN INTELIGENTE
    # -----------------------------------------------
    plan_list, meta = generar_plan_profesional(df_prog, df_senas)  # Ya devuelve la lista con descripcion

    salida = {
        "usuario_id": usuario_id,
        "plan": plan_list,
        "meta": meta
    }

    # -----------------------------------------------
    # IMPRIMIR → Node.js recibe esto
    # -----------------------------------------------
    print(json.dumps(salida, ensure_ascii=False))


if __name__ == "__main__":
    main()