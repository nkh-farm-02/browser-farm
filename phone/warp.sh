#!/bin/bash
# WARP userspace probe (wgcf MIT + wireproxy ISC), no root. Prints counts only.
D=$(mktemp -d); cd $D
curl -sfL -o wgcf https://github.com/ViRb3/wgcf/releases/download/v2.3.1/wgcf_2.3.1_linux_amd64 && chmod +x wgcf || { echo "wgcf download failed"; exit 1; }
curl -sfL https://github.com/windtf/wireproxy/releases/download/v1.1.3/wireproxy_linux_amd64.tar.gz | tar xz || { echo "wireproxy download failed"; exit 1; }
./wgcf register --accept-tos >/dev/null 2>&1; ./wgcf generate >/dev/null 2>&1; [ -s wgcf-profile.conf ] || { echo "wgcf register failed"; exit 1; }
printf '\n[Socks5]\nBindAddress = 127.0.0.1:1081\n' >> wgcf-profile.conf
nohup ./wireproxy -c wgcf-profile.conf >wp.log 2>&1 & WP=$!
sleep 6
echo "direct: $(curl -s -m 15 https://www.cloudflare.com/cdn-cgi/trace | grep -E '^(warp|loc)=' | tr '\n' ' ')"
echo "warp:   $(curl -s -m 20 --socks5-hostname 127.0.0.1:1081 https://www.cloudflare.com/cdn-cgi/trace | grep -E '^(warp|loc)=' | tr '\n' ' ')"
for u in https://cloud.cerebras.ai/ https://cloud.sambanova.ai/ https://dashboard.cohere.com/welcome/login https://huggingface.co/join https://github.com/signup; do
  echo "$u direct=$(curl -s -m 20 -o /dev/null -w '%{http_code}' -A 'Mozilla/5.0' $u) warp=$(curl -s -m 25 --socks5-hostname 127.0.0.1:1081 -o /dev/null -w '%{http_code}' -A 'Mozilla/5.0' $u)"
done
kill $WP; cd /; rm -rf $D; echo done
