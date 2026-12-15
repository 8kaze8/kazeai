import sys,re,urllib.request
url=sys.argv[1]
try:
  r=urllib.request.urlopen(url); code=r.status; html=r.read().decode()
except urllib.error.HTTPError as e:
  code=e.code; html=e.read().decode()
b=re.search(r"<body[^>]*>(.*)</body>",html,re.S); b=b.group(1) if b else ""
b=re.sub(r"<(script|template|style)[^>]*>.*?</\1>","",b,flags=re.S)
b=re.sub(r'<div hidden[^>]*>.*?</div>',"",b,flags=re.S)
txt=re.sub(r"\s+"," ",re.sub(r"<[^>]+>"," ",b)).strip()
print(f"{code} | {txt[:160]}")
