#!/usr/bin/env python3
"""Build docs/demo.mp4: English TTS + burned captions over real screens/evidence.
Uses edge-tts (proxy from environment, never printed), Pillow slides, ffmpeg."""
import json, os, subprocess, sys, textwrap
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TMP = "/tmp/sealedflap-video"; os.makedirs(TMP, exist_ok=True)
W, H = 1280, 720
BG, CARD, INK, MUT, ACC, GRN, RED = (11,15,20),(20,27,36),(232,238,244),(154,168,182),(245,197,66),(52,211,153),(248,113,113)
F = "/usr/share/fonts/truetype/dejavu/"
def font(name, size): return ImageFont.truetype(F + name, size)
B, R, M = "DejaVuSans-Bold.ttf", "DejaVuSans.ttf", "DejaVuSansMono.ttf"

ev = json.load(open(os.path.join(ROOT, "docs/testnet-rehearsal.json")))
SCENES = [
 dict(title="SealedFlap", sub="Privacy-powered fair token launches on Flap (BNB Chain)",
      img="assets/screenshot-mobile.png",
      bullets=["Sealed-bid batch auction instead of a sniper race",
               "Private for participants · public for creators",
               "No signer — the agent cannot launch a token"],
      say="Flap launches are a sniper race. Bots front-run the first blocks, and honest bidders leak their size and intent in public. SealedFlap replaces the race with a sealed-bid batch auction: participants stay private, creators disclose more, and speed buys nothing."),
 dict(title="Live Flap verification (read-only)", sub="Real evidence from npm run demo",
      code=['$ npm run demo',
            '1) Live Flap Portal check (allowlisted RPC):',
            '   chainId 56 · block 141,322,856',
            '   Portal      0xe2cE...9De0  code 2,882 bytes',
            '   VaultPortal 0x9049...4C06  code 2,882 bytes',
            '   read-only eth_getCode · no keys, no signing'],
      say="First, live proof. The agent verifies Flap's Portal and Vault Portal contracts directly on BNB Chain, chain fifty-six, through an allowlisted RPC. It is read-only: no keys, no signing, no funds at risk."),
 dict(title="Fair-launch guardrails", sub="Block / warn verdicts before any launch",
      code=['2) Preflight (sample): verdict WARN · score 88',
            '   warn: no IPFS metadata CID yet',
            '   warn: no audit claimed — say so plainly',
            '3) Block example: dev buy 40% · wallet cap 50%',
            '   BLOCK dev-buy   (>5% of raise)',
            '   BLOCK wallet-cap (one wallet dominates)'],
      say="Next, guardrails. A sample launch scores eighty-eight with its gaps named plainly: no metadata CID yet, and no audit claimed. But a forty percent dev buy, or a fifty percent wallet cap, is blocked outright. Anonymous tax beneficiaries are blocked too."),
 dict(title="Sealed auction → uniform clearing", sub="Simulated settlement, labeled SIMULATED_SETTLEMENT_NOT_ONCHAIN",
      img="assets/screenshot-desktop.png",
      bullets=["Commitments are salted hashes only — amount + limit hidden",
               "Clearing 0.25 BNB / 1M · whale 5 → 1.2 BNB (capped)",
               "Marginal bids pro-rata · low bid rejected · order irrelevant"],
      say="Now the auction. During the window, bids exist only as salted hash commitments; amounts and limit prices stay hidden, and losing sizes never publish. After reveal, everyone clears at one uniform price, zero point two five B N B per million. The whale bidding five is capped at one point two. Marginal bids fill pro-rata, the low bid is rejected, and batch order is irrelevant."),
 dict(title="BSC testnet rehearsal (chain 97)", sub="Real on-chain commit → reveal → finalize → withdraw",
      code=[f'contract {ev["contract"]}',
            f'deploy   {ev["deployTx"][:42]}...',
            f'commit   {ev["commitTx"][:42]}...',
            f'reveal   {ev["revealTx"][:42]}...',
            f'finalize {ev["finalizeTx"][:42]}...',
            f'withdraw {ev["withdrawTx"][:42]}...',
            '0.001 tBNB deposit fully withdrawn · no token launched'],
      say="This flow also ran for real on B S C testnet, chain ninety-seven: deploy, commit, reveal, finalize, and withdraw, with the test deposit returned in full. No token was launched. The transaction hashes are in the repository evidence file."),
 dict(title="Honest scope + roadmap", sub="8/8 tests · CLI + MCP (5 tools) + web simulator",
      bullets=["Commit-reveal is not ZK — reveals are public after close",
               "Mainnet settlement simulated + labeled; no token launched",
               "Roadmap: on-chain auction, reveal bonds, privacy rail"],
      say="Honest scope: commit-reveal is not zero knowledge, and mainnet settlement in this build is simulated and labeled as such. Eight of eight tests pass, covering tamper rejection, caps, and order irrelevance. Next: the on-chain auction with reveal bonds and a privacy rail. SealedFlap: private for participants, public for creators."),
]

def slide(scene, caption):
    im = Image.new("RGB", (W, H), BG); d = ImageDraw.Draw(im)
    d.rounded_rectangle([48, 36, 430, 72], 18, outline=ACC)
    d.text((66, 44), "BNB Privacy Hackathon · Flap track", font=font(R, 17), fill=ACC)
    d.text((48, 92), scene["title"], font=font(B, 44), fill=INK)
    d.text((48, 150), scene["sub"], font=font(R, 21), fill=MUT)
    text_w = 740 if scene.get("img") else 1180
    y = 215
    for b in scene.get("bullets", []):
        for i, line in enumerate(textwrap.wrap(b, 52 if scene.get("img") else 82)):
            d.text((76 if i else 48, y), ("•  " + line) if i == 0 else line,
                   font=font(R, 25), fill=INK); y += 36
        y += 22
    if scene.get("code"):
        d.rounded_rectangle([48, y, 1232, y + 38*len(scene["code"]) + 36], 14, fill=CARD)
        cy = y + 20
        for line in scene["code"]:
            col = RED if "BLOCK" in line else (GRN if line.startswith("$") else INK)
            d.text((76, cy), line, font=font(M, 23), fill=col); cy += 38
    if scene.get("img"):
        shot = Image.open(os.path.join(ROOT, scene["img"])).convert("RGB")
        shot.thumbnail((400, 400))
        im.paste(shot, (1232 - shot.width, 200))
        d.rounded_rectangle([1232-shot.width-2, 198, 1234, 202+shot.height], 8, outline=(60,72,86))
    # caption bar
    d.rectangle([0, H-104, W, H], fill=(0,0,0))
    lines = textwrap.wrap(caption, 88)
    cy = H - 104 + max(8, (104 - 30*len(lines))//2)
    for line in lines:
        w = d.textlength(line, font=font(B, 24))
        d.text(((W-w)/2, cy), line, font=font(B, 24), fill=(255,255,255)); cy += 30
    return im

def chunks(text, n=13):
    words, out = text.split(), []
    for i in range(0, len(words), n): out.append(" ".join(words[i:i+n]))
    return out

def dur(path):
    return float(subprocess.run(["ffprobe","-v","error","-show_entries","format=duration",
        "-of","csv=p=0",path], capture_output=True, text=True, check=True).stdout)

def main():
    proxy = os.environ.get("https_proxy") or os.environ.get("HTTPS_PROXY")
    frames, audios, srt, t = [], [], [], 0.0
    for i, scene in enumerate(SCENES):
        mp3 = f"{TMP}/scene{i}.mp3"
        cmd = ["edge-tts", "--voice", "en-US-ChristopherNeural", "--rate=-4%",
               "--text", scene["say"], "--write-media", mp3]
        if proxy: cmd += ["--proxy", proxy]
        subprocess.run(cmd, check=True, capture_output=True)
        total = dur(mp3); audios.append(mp3)
        cs = chunks(scene["say"]); words = sum(len(c.split()) for c in cs)
        for j, c in enumerate(cs):
            d = total * len(c.split()) / words
            png = f"{TMP}/f{i}_{j}.png"; slide(scene, c).save(png)
            frames.append((png, d))
            fmt = lambda s: f"{int(s//3600):02d}:{int(s//60)%60:02d}:{s%60:06.3f}".replace(".", ",")
            srt.append(f"{len(srt)+1}\n{fmt(t)} --> {fmt(t+d)}\n{c}\n"); t += d
        print(f"scene {i}: {total:.1f}s")
    with open(f"{TMP}/frames.txt", "w") as f:
        for png, d in frames: f.write(f"file '{png}'\nduration {d:.3f}\n")
        f.write(f"file '{frames[-1][0]}'\n")
    with open(f"{TMP}/audio.txt", "w") as f:
        for a in audios: f.write(f"file '{a}'\n")
    subprocess.run(["ffmpeg","-y","-v","error","-f","concat","-safe","0","-i",f"{TMP}/audio.txt",
                    "-c:a","aac","-b:a","128k",f"{TMP}/audio.m4a"], check=True)
    out = os.path.join(ROOT, "docs/demo.mp4")
    subprocess.run(["ffmpeg","-y","-v","error","-f","concat","-safe","0","-i",f"{TMP}/frames.txt",
                    "-i",f"{TMP}/audio.m4a","-c:v","libx264","-preset","veryfast","-threads","2","-pix_fmt","yuv420p","-r","30",
                    "-c:a","aac","-shortest","-movflags","+faststart",out], check=True)
    open(os.path.join(ROOT, "docs/demo.srt"), "w").write("\n".join(srt))
    print(f"demo.mp4 {dur(out):.1f}s {os.path.getsize(out)} bytes, {len(frames)} caption frames")

if __name__ == "__main__":
    main()
