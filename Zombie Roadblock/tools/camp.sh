# campaign in ten-level slices, five at a time:  camp.sh <skill> <outdir>
cd "$(dirname "$0")/.."; seq 1 10 71 | xargs -P5 -I{} sh -c 'e=$(( {} + 9 )); node tools/bot.mjs . campaign '$1' 45 {} $e > "'"$2"'/s{}.txt" 2>&1'
for i in $(seq 1 10 71); do echo "[$i]" $(grep -v '^ \|^}' "$2/s$i.txt" | sed 's/, damage.*//' | tr '\n' ';' ); done
