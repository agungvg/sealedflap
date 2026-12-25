#!/usr/bin/env python3
"""BSC testnet (chain 97) sealed-auction rehearsal for SealedFlap.

Deploys SealedAuctionRehearsal, then runs commit -> reveal -> finalize ->
withdraw with a tiny testnet deposit. Testnet only: no token, no launch,
deposit fully withdrawn. The private key is read programmatically from
DEPLOYER_FILE (default: ../zama-confidential-agent/.deployer.txt), used
only in-process for ECDSA signing, and never printed or written anywhere.
Keccak-256 is delegated to `cast keccak` (hash input only, never the key).
"""
import hashlib, hmac, json, os, re, subprocess, sys, time, urllib.request

RPC = "https://data-seed-prebsc-1-s1.bnbchain.org:8545"
EXPECTED = "0xe371bb26c3623d78e196a2887A6C87Fc5C2E188F"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AMOUNT_WEI = 1_000_000_000_000_000          # 0.001 tBNB rehearsal deposit
LIMIT_PRICE = 250_000_000_000_000_000       # 0.25 scaled 1e18, matches demo
SALT = "0x" + "00" * 31 + "01"              # public demo salt, rehearsal only

# --- secp256k1 (signing only) ---
P = 0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEFFFFFC2F
N = 0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364141
G = (0x79BE667EF9DCBBAC55A06295CE870B07029BFCDB2DCE28D959F2815B16F81798,
     0x483ADA7726A3C4655DA4FBFC0E1108A8FD17B448A68554199C47D08FFB10D4B8)
def add(a, b):
    if a is None: return b
    if b is None: return a
    x1, y1 = a; x2, y2 = b
    if x1 == x2 and (y1 + y2) % P == 0: return None
    m = ((3*x1*x1) * pow(2*y1, P-2, P) if a == b
         else (y2-y1) * pow(x2-x1, P-2, P)) % P
    x3 = (m*m - x1 - x2) % P
    return x3, (m*(x1-x3) - y1) % P
def mul(k, pt=G):
    r = None
    while k:
        if k & 1: r = add(r, pt)
        pt = add(pt, pt); k >>= 1
    return r
def keccak(data: bytes) -> bytes:
    out = subprocess.run(["cast", "keccak", "0x" + data.hex()],
                         capture_output=True, text=True, check=True).stdout.strip()
    return bytes.fromhex(out[2:])
def sign(priv: int, digest: bytes):
    # RFC 6979 deterministic k (HMAC-SHA256)
    z = int.from_bytes(digest, "big")
    bx = priv.to_bytes(32, "big") + (z % N).to_bytes(32, "big")
    v, k = b"\x01"*32, b"\x00"*32
    k = hmac.new(k, v + b"\x00" + bx, hashlib.sha256).digest()
    v = hmac.new(k, v, hashlib.sha256).digest()
    k = hmac.new(k, v + b"\x01" + bx, hashlib.sha256).digest()
    v = hmac.new(k, v, hashlib.sha256).digest()
    while True:
        v = hmac.new(k, v, hashlib.sha256).digest()
        cand = int.from_bytes(v, "big")
        if 1 <= cand < N:
            rx, ry = mul(cand)
            r = rx % N
            if r:
                s = (pow(cand, N-2, N) * (z + r*priv)) % N
                if s:
                    rec = (ry & 1) | (2 if rx >= N else 0)
                    if s > N//2: s, rec = N - s, rec ^ 1
                    return r, s, rec
        k = hmac.new(k, v + b"\x00", hashlib.sha256).digest()
        v = hmac.new(k, v, hashlib.sha256).digest()

# --- RLP + RPC ---
def rlp(x):
    if isinstance(x, int):
        b = b"" if x == 0 else x.to_bytes((x.bit_length()+7)//8, "big")
        return rlp(b)
    if isinstance(x, bytes):
        if len(x) == 1 and x[0] < 0x80: return x
        if len(x) < 56: return bytes([0x80+len(x)]) + x
        lb = len(x).to_bytes((len(x).bit_length()+7)//8, "big")
        return bytes([0xb7+len(lb)]) + lb + x
    payload = b"".join(rlp(i) for i in x)
    if len(payload) < 56: return bytes([0xc0+len(payload)]) + payload
    lb = len(payload).to_bytes((len(payload).bit_length()+7)//8, "big")
    return bytes([0xf7+len(lb)]) + lb + payload
def rpc(method, params):
    req = urllib.request.Request(RPC, data=json.dumps(
        {"jsonrpc": "2.0", "id": 1, "method": method, "params": params}).encode(),
        headers={"Content-Type": "application/json"})
    r = json.load(urllib.request.urlopen(req, timeout=30))
    if "error" in r: raise RuntimeError(f"{method}: {r['error']}")
    return r["result"]

class Sender:
    def __init__(self, priv, addr):
        self.priv, self.addr, self.nonce = priv, addr, None
    def send(self, to, data: bytes, value=0):
        chain_nonce = max(int(rpc("eth_getTransactionCount", [self.addr, t]), 16)
                          for t in ("latest", "pending"))
        nonce = chain_nonce if self.nonce is None else max(chain_nonce, self.nonce)
        self.nonce = nonce + 1
        gas_price = int(rpc("eth_gasPrice", []), 16)
        tx = {"from": self.addr, "value": hex(value), "data": "0x"+data.hex()}
        if to: tx["to"] = to
        gas = int(int(rpc("eth_estimateGas", [tx]), 16) * 1.3) + 21000
        to_b = bytes.fromhex(to[2:]) if to else b""
        fields = [nonce, gas_price, gas, to_b, value, data, 97, 0, 0]
        r, s, rec = sign(self.priv, keccak(rlp(fields)))
        raw = rlp(fields[:6] + [97*2 + 35 + rec, r, s])
        txh = rpc("eth_sendRawTransaction", ["0x" + raw.hex()])
        for _ in range(60):
            rcpt = rpc("eth_getTransactionReceipt", [txh])
            if rcpt:
                assert rcpt["status"] == "0x1", f"tx reverted {txh}"
                return txh, rcpt
            time.sleep(2)
        raise TimeoutError(txh)

def abi_word(x): return x.to_bytes(32, "big")
def selector(sig): return keccak(sig.encode())[:4]

def main():
    path = os.environ.get("DEPLOYER_FILE",
        os.path.join(ROOT, "..", "zama-confidential-agent", ".deployer.txt"))
    m = re.search(r"(?:0x)?([0-9a-fA-F]{64})", open(path).read().split("Private key")[-1])
    if not m: sys.exit("no key found in deployer file")
    priv = int(m.group(1), 16)
    x, y = mul(priv)
    addr = "0x" + keccak(x.to_bytes(32, "big") + y.to_bytes(32, "big"))[-20:].hex()
    assert addr.lower() == EXPECTED.lower(), f"deployer mismatch: {addr}"
    assert int(rpc("eth_chainId", []), 16) == 97, "not BSC testnet"
    bal = int(rpc("eth_getBalance", [addr, "latest"]), 16)
    print(f"deployer {addr} chain 97 balance {bal/1e18:.6f} tBNB")
    assert bal > 3_000_000_000_000_000, "insufficient tBNB"
    snd = Sender(priv, addr)

    art = json.load(open(os.path.join(
        ROOT, "contracts-out/SealedAuctionRehearsal.sol/SealedAuctionRehearsal.json")))
    bytecode = bytes.fromhex(art["bytecode"]["object"][2:])
    deploy_tx, rcpt = snd.send(None, bytecode + abi_word(60) + abi_word(90))
    contract = rcpt["contractAddress"]
    print("deployed", contract, "tx", deploy_tx)

    salt_b = bytes.fromhex(SALT[2:])
    commitment = keccak(bytes(12) + bytes.fromhex(addr[2:]) +
                        abi_word(AMOUNT_WEI) + abi_word(LIMIT_PRICE) + salt_b)
    commit_tx, _ = snd.send(contract, selector("commit(bytes32)") + commitment)
    print("commit tx", commit_tx, "commitment 0x" + commitment.hex())
    def call_u(sig):
        return int(rpc("eth_call", [{"to": contract,
            "data": "0x" + selector(sig).hex()}, "latest"]), 16)
    wait = call_u("commitDeadline()") - int(time.time()) + 5
    if wait > 0: print(f"waiting {wait}s for reveal window"); time.sleep(wait)
    reveal_tx, _ = snd.send(contract, selector("reveal(uint256,bytes32)") +
                            abi_word(LIMIT_PRICE) + salt_b, value=AMOUNT_WEI)
    print("reveal tx", reveal_tx)
    wait = call_u("revealDeadline()") - int(time.time()) + 5
    if wait > 0: print(f"waiting {wait}s for finalize"); time.sleep(wait)
    finalize_tx, _ = snd.send(contract, selector("finalize(uint256)") + abi_word(LIMIT_PRICE))
    print("finalize tx", finalize_tx)
    withdraw_tx, _ = snd.send(contract, selector("withdraw()"))
    print("withdraw tx", withdraw_tx)
    bal2 = int(rpc("eth_getBalance", [addr, "latest"]), 16)
    print(f"final balance {bal2/1e18:.6f} tBNB (gas only spent, deposit returned)")

    evidence = {
        "network": "BSC testnet", "chainId": 97, "contract": contract,
        "deployer": addr, "deployTx": deploy_tx, "commitTx": commit_tx,
        "commitment": "0x" + commitment.hex(), "revealTx": reveal_tx,
        "finalizeTx": finalize_tx, "withdrawTx": withdraw_tx,
        "depositWei": AMOUNT_WEI, "limitPriceScaled1e18": LIMIT_PRICE,
        "note": "Rehearsal only: no token launched, deposit fully withdrawn. "
                "Mainnet settlement remains SIMULATED_SETTLEMENT_NOT_ONCHAIN.",
        "explorer": f"https://testnet.bscscan.com/address/{contract}",
    }
    with open(os.path.join(ROOT, "docs", "testnet-rehearsal.json"), "w") as f:
        json.dump(evidence, f, indent=2)
    print(json.dumps(evidence, indent=2))

if __name__ == "__main__":
    main()
