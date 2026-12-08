#!/bin/bash
# Upload each portrait as both the card art (h-) and the cutout (c-).
B=https://game-production-fbe48374.up.railway.app; T=c00af0419499a303b151b72c19b4cf3d
for f in art/*.png; do id=$(basename $f .png); for p in h c; do printf "%s-%s:%s " $p $id $(curl -s -o /dev/null -w "%{http_code}" -X POST -H "x-upload-token: $T" -H "content-type: image/png" --data-binary @$f $B/api/art/$p-$id); done; done; echo
