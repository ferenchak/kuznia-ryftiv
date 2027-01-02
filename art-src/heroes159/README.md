# v160: the cards of Lethiel and the Old Vixen
Sources: /mnt/project-files/riftforge/tripo/cards-v159/ (lh2 = Lethiel's hand in a close-up, v2 = the Vixen's whole new picture, t = v2 at card size without the third bunch of fingers, ol, ols, ov = the old cards).
- `pen.py ol.webp lh2.png <folder>/ ol.webp ols.webp`: only the hand comes from the picture model, asked for as a close-up of the card and laid back by matching points. Nothing else loses detail. The best way for a wrong hand or weapon.
- `third.py t.png`, `keen.py t.png ov.webp vixen.png`, then `heroes124/cards.py <dir> vixen`: the old head, collar, chest plate and boots are bent onto the new picture wherever they match.
- Then `python3 art-src/avif/make.py v47/h/` and a higher `?v=` in cards.ts and cast.ts.
