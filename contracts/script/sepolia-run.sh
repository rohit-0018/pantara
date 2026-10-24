#!/usr/bin/env bash
# End-to-end run of PantaraEscrow on Arbitrum Sepolia with Pantara Test USDC. Real transactions; balances checked after each.
set -euo pipefail
export PATH="$HOME/.foundry/bin:$PATH"

RPC=https://sepolia-rollup.arbitrum.io/rpc
CHAIN=421614
PWF="$HOME/.foundry/pantara-sepolia.pw"
E=${ESCROW:-0xd5D148bb62e8AeD1C5a7fB76ae4d7F7C1b6E0d9E}
T=${TEST_USDC:-0xF59DBb46F062d68A82eAdA422ee14e709dF13A5e}
DEPLOYER=0x1A6e27E549F7300c568a33619172637e8E4E20fC
RECORDER=0xfD540b12341891223Dd0d6E3c6a7805D21c7Cf6A
ARBITER=0x6382e65DB72fC05b091791040A4De6ebd6713346
TREASURY=0xDa27244fB00035Da677435Ef4CD7ba7CEBAc11cf
CLIENT=0x60A15c9dBeb48E5DC3358F465cC596fe1846061D
FREELANCER=0xCd74F5abD1A1EA3023B940Ca7D016F224f05757D
TUPLE="(bytes32,address,address,uint128,uint16,uint64,uint64)"
RUN="${RUN_TAG:-$(date +%s)}"
FAILS=0

[ "$(cast chain-id --rpc-url $RPC)" = "$CHAIN" ] || { echo "not Arbitrum Sepolia"; exit 1; }

send() { # send <account> <to> <sig> [args...]  → prints the tx hash, fails on a reverted tx
  local acct=$1; shift
  local out; out=$(cast send "$@" --account "pantara-sepolia-$acct" --password-file "$PWF" --rpc-url $RPC --chain $CHAIN --json)
  local status; status=$(echo "$out" | python -c "import json,sys;print(int(json.load(sys.stdin)['status'],16))")
  local hash; hash=$(echo "$out" | python -c "import json,sys;print(json.load(sys.stdin)['transactionHash'])")
  [ "$status" = "1" ] || { echo "  REVERTED $hash"; exit 1; }
  echo "  tx $hash"
}
refused() { # refused <from> <expected error> <to> <sig> [args...]  → simulates; passes if it reverts with that error
  local from=$1 want=$2; shift 2
  local out; if out=$(cast call --from "$from" "$@" --rpc-url $RPC 2>&1); then echo "  FAIL: expected $want, call succeeded"; FAILS=$((FAILS+1)); return; fi
  local sel; sel=$(cast sig "$want")
  if echo "$out" | grep -qi -- "$sel\|$want"; then echo "  refused as expected: $want"; else echo "  FAIL: expected $want, got: $(echo "$out" | tail -1)"; FAILS=$((FAILS+1)); fi
}
bal() { cast call $T "balanceOf(address)(uint256)" "$1" --rpc-url $RPC | awk '{print $1}'; }
usd() { python -c "print(f'{int($1)/1e6:,.2f}')"; }
expect() { # expect <label> <got> <want>
  if [ "$2" = "$3" ]; then echo "  ok  $1 = $(usd $2) tUSDC"; else echo "  FAIL $1: got $(usd $2), want $(usd $3)"; FAILS=$((FAILS+1)); fi
}
now() { cast block latest --field timestamp --rpc-url $RPC; }

# fund <name> <amount base units> <deliverBy seconds from now>: the recorder signs typed data, the client funds
fund() {
  local name=$1 amount=$2 window=$3
  ID=$(cast keccak "sepolia-run-$RUN-$name")
  local t; t=$(now)
  DELIVER_BY=$((t + window)); local expires=$((t + 3600))
  cat > "$TMP/terms.json" <<JSON
{"types":{"EIP712Domain":[{"name":"name","type":"string"},{"name":"version","type":"string"},{"name":"chainId","type":"uint256"},{"name":"verifyingContract","type":"address"}],
 "Terms":[{"name":"id","type":"bytes32"},{"name":"payer","type":"address"},{"name":"payee","type":"address"},{"name":"amount","type":"uint128"},{"name":"feeBps","type":"uint16"},{"name":"deliverBy","type":"uint64"},{"name":"expiresAt","type":"uint64"}]},
 "primaryType":"Terms",
 "domain":{"name":"PantaraEscrow","version":"2","chainId":$CHAIN,"verifyingContract":"$E"},
 "message":{"id":"$ID","payer":"$CLIENT","payee":"$FREELANCER","amount":"$amount","feeBps":250,"deliverBy":$DELIVER_BY,"expiresAt":$expires}}
JSON
  SIG=$(cast wallet sign --data --from-file "$TMP/terms.json" --account pantara-sepolia-recorder --password-file "$PWF")
  TERMS="($ID,$CLIENT,$FREELANCER,$amount,250,$DELIVER_BY,$expires)"
  send client $E "fund($TUPLE,bytes)" "$TERMS" "$SIG"
}

TMP=$(mktemp -d)
echo "== setup (run $RUN)"
for who in $RECORDER $ARBITER $CLIENT $FREELANCER; do
  if [ "$(cast balance $who --rpc-url $RPC)" -lt 500000000000000 ]; then send deployer $who --value 0.001ether >/dev/null; fi
done
echo "  gas money sent to the recorder, arbiter, client and freelancer"
send deployer $T "mint(address,uint256)" $CLIENT 10000000000 >/dev/null
send client $T "approve(address,uint256)" $E $(cast max-uint) >/dev/null
echo "  minted 10,000 tUSDC to the client, who approved the escrow"

echo "== F (started first, finished last): nothing delivered by deliverBy, the client takes it back"
fund reclaim 250000000 90
ID_F=$ID; DELIVER_BY_F=$DELIVER_BY
refused $CLIENT "NotYet()" $E "reclaim(bytes32)" $ID_F

echo "== A: fund 1,500, the client releases; 2.5% fee to the treasury"
c0=$(bal $CLIENT); f0=$(bal $FREELANCER); t0=$(bal $TREASURY)
fund release 1500000000 2592000
send client $E "release(bytes32)" $ID
expect "freelancer received" $(( $(bal $FREELANCER) - f0 )) 1462500000
expect "treasury fee" $(( $(bal $TREASURY) - t0 )) 37500000
expect "client paid" $(( c0 - $(bal $CLIENT) )) 1500000000

echo "== G: refusals (simulated, no gas)"
refused $CLIENT "AlreadyExists()" $E "fund($TUPLE,bytes)" "$TERMS" "$SIG"
fund_bad_id=$(cast keccak "sepolia-run-$RUN-tampered")
refused $CLIENT "BadSignature()" $E "fund($TUPLE,bytes)" "($fund_bad_id,$CLIENT,$FREELANCER,1000000,250,$((DELIVER_BY)),$(( $(now) + 3600 )))" "$SIG"
refused $FREELANCER "NotAllowed()" $E "fund($TUPLE,bytes)" "$TERMS" "$SIG"

echo "== B: delivered starts a 14-day review; before it ends only the client may release"
fund review 200000000 2592000
send recorder $E "delivered(bytes32)" $ID
ends=$(cast call $E "deals(bytes32)(address,uint64,address,uint64,uint128,uint16,uint8)" $ID --rpc-url $RPC | sed -n 4p | awk '{print $1}')
echo "  review ends at $(date -u -d @$ends '+%Y-%m-%d %H:%M UTC' 2>/dev/null || echo $ends)"
refused $FREELANCER "NotYet()" $E "release(bytes32)" $ID
refused $DEPLOYER "NotAllowed()" $E "delivered(bytes32)" $ID
send client $E "release(bytes32)" $ID

echo "== C: the freelancer hands the money back, no fee"
c0=$(bal $CLIENT); t0=$(bal $TREASURY)
fund refund 300000000 2592000
send freelancer $E "refund(bytes32)" $ID
expect "client back to where it was" $(bal $CLIENT) $c0
expect "treasury fee" $(( $(bal $TREASURY) - t0 )) 0

echo "== D: a dispute, Pantara (the agent) splits 600 / 400"
c0=$(bal $CLIENT); f0=$(bal $FREELANCER); t0=$(bal $TREASURY)
fund dispute 1000000000 2592000
send client $E "dispute(bytes32)" $ID
refused $CLIENT "WrongState(uint8)" $E "release(bytes32)" $ID
refused $FREELANCER "NotAllowed()" $E "settle(bytes32,uint128)" $ID 600000000
send recorder $E "settle(bytes32,uint128)" $ID 600000000
expect "freelancer received" $(( $(bal $FREELANCER) - f0 )) 585000000
expect "treasury fee" $(( $(bal $TREASURY) - t0 )) 15000000
expect "client net paid" $(( c0 - $(bal $CLIENT) )) 600000000

echo "== E: the freelancer's wallet is frozen at release; the payment waits, then is withdrawn"
f0=$(bal $FREELANCER); t0=$(bal $TREASURY)
fund frozen 100000000 2592000
send deployer $T "freeze(address,bool)" $FREELANCER true
send client $E "release(bytes32)" $ID
expect "treasury fee still moved" $(( $(bal $TREASURY) - t0 )) 2500000
expect "owed to the freelancer" $(cast call $E "owed(address)(uint256)" $FREELANCER --rpc-url $RPC | awk '{print $1}') 97500000
refused $FREELANCER "Frozen(address)" $E "withdraw()"
send deployer $T "freeze(address,bool)" $FREELANCER false
send freelancer $E "withdraw()"
expect "freelancer received after unfreezing" $(( $(bal $FREELANCER) - f0 )) 97500000

echo "== F (finish): wait for deliverBy, then the client reclaims"
while [ "$(now)" -lt "$DELIVER_BY_F" ]; do cast rpc evm_mine --rpc-url $RPC >/dev/null 2>&1 || true; python -c "import time;time.sleep(5)"; done
c0=$(bal $CLIENT)
send client $E "reclaim(bytes32)" $ID_F
expect "client got it back" $(( $(bal $CLIENT) - c0 )) 250000000

echo "== the books"
held=$(cast call $E "totalHeld()(uint256)" --rpc-url $RPC | awk '{print $1}')
owed=$(cast call $E "totalOwed()(uint256)" --rpc-url $RPC | awk '{print $1}')
inside=$(bal $E)
echo "  escrow holds $(usd $inside) tUSDC; open deals $(usd $held); owed $(usd $owed)"
[ "$inside" = "$((held + owed))" ] && echo "  ok  balance = held + owed" || { echo "  FAIL balance != held + owed"; FAILS=$((FAILS+1)); }
rm -rf "$TMP"
echo "== $FAILS failure(s)"
exit $FAILS
