"""Une fuente/*.js en index.html. Uso: python tools/construir.py [--extraer]
--extraer vuelve a generar 20_simulacion.js desde el juego original (que solo se lee)."""
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
FUENTE = RAIZ / 'fuente'


def armar():
    codigo = '\n'.join(p.read_text(encoding='utf-8') for p in sorted(FUENTE.glob('[0-9]*.js')))
    if '</script' in codigo.lower():
        raise SystemExit('El código contiene </script')
    return (FUENTE / 'plantilla.html').read_text(encoding='utf-8').replace('/*CODIGO*/', codigo)


if __name__ == '__main__':
    if '--extraer' in sys.argv:
        subprocess.run([sys.executable, str(RAIZ / 'tools' / 'extraer_simulacion.py')], check=True)
    pagina = armar()
    peso = len(pagina.encode('utf-8'))
    if peso > 1_500_000:
        raise SystemExit(f'index.html pesa {peso} bytes: supera 1,5 MB')
    (RAIZ / 'index.html').write_text(pagina, encoding='utf-8', newline='\n')
    print(f'index.html: {peso / 1024:.0f} KB')
