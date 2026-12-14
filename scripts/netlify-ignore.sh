#!/bin/sh
# Netlify kalder denne før hvert build. Exit 0 = spring buildet over, exit 1 = byg.
# Hvorfor: Netlify Free giver 300 credits om måneden, og hver produktionsudgivelse
# koster 15. Vi udgiver derfor kun, når commit-beskeden beder om det:
#   - "[udgiv]" i beskeden (ugentlig udgivelse mandag eller noget, der haster)
#   - "Månedlig genopbygning" (efter månedens dataudtræk den 10.)
# Forhåndsvisninger af pull requests koster ikke credits og bygges altid.
if [ "$CONTEXT" != "production" ]; then
  exit 1
fi
MSG=$(git log -1 --format=%B)
if echo "$MSG" | grep -qiE '\[udgiv\]|Månedlig genopbygning'; then
  echo "Udgiver: commit-beskeden beder om det."
  exit 1
fi
echo "Springer over: ingen [udgiv] i commit-beskeden. Næste ugentlige udgivelse tager ændringen med."
exit 0
