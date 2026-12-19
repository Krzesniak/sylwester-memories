from pathlib import Path
from html import unescape
import json

path = Path("package-lock.json")

content = path.read_text(encoding="utf-8")
decoded = unescape(content)

# Sprawdzenie poprawności JSON przed zapisaniem
json.loads(decoded)

path.write_text(decoded, encoding="utf-8")

print("Gotowe! package-lock.json został poprawiony.")