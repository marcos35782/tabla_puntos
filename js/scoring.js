/**
 * Motor de puntos compartido entre la web (navegador) y los scripts/tests (Node).
 * Es la ÚNICA fuente de verdad del cálculo: si cambia el reglamento, se cambia acá.
 */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.Scoring = factory();
})(typeof self !== 'undefined' ? self : this, function () {

    /** Puntos que obtiene cada piloto en una carrera: { [driverId]: puntos } */
    function computeRacePoints(race, pointsSystem) {
        const pts = {};
        race.results.forEach((res) => {
            pts[res.driverId] = res.dnf ? 0 : (pointsSystem[res.position - 1] || 0);
        });
        if (race.poleBonus && race.poleDriverId) {
            pts[race.poleDriverId] = (pts[race.poleDriverId] || 0) + 1;
        }
        if (race.flBonus && race.fastestLapDriverId) {
            const r = race.results.find((x) => x.driverId === race.fastestLapDriverId);
            if (r && !r.dnf && r.position <= 10) pts[race.fastestLapDriverId] += 1;
        }
        return pts;
    }

    /** Tabla general ordenada: Puntos -> Victorias -> Podios -> Vueltas rápidas */
    function calculateStandings(state) {
        const statsMap = {};
        state.drivers.forEach((driver) => {
            const bonus = Number(driver.bonusPoints) || 0;
            const license = driver.licensePoints !== undefined ? Math.min(5, Math.max(0, Number(driver.licensePoints))) : 5;
            statsMap[driver.id] = {
                ...driver,
                bonusPoints: bonus,
                bonusNote: driver.bonusNote || '',
                licensePoints: license,
                points: bonus,
                wins: 0, podiums: 0, poles: 0, fastestLaps: 0, racesCount: 0, dnfs: 0,
                historyPoints: [],
            };
        });

        state.races.forEach((race) => {
            const racePts = computeRacePoints(race, state.pointsSystem);
            race.results.forEach((res) => {
                const st = statsMap[res.driverId];
                if (!st) return;
                st.racesCount += 1;
                if (res.dnf) st.dnfs += 1;
                else {
                    if (res.position === 1) st.wins += 1;
                    if (res.position <= 3) st.podiums += 1;
                }
            });
            Object.entries(racePts).forEach(([id, p]) => { if (statsMap[id]) statsMap[id].points += p; });
            if (statsMap[race.poleDriverId]) statsMap[race.poleDriverId].poles += 1;
            if (statsMap[race.fastestLapDriverId]) statsMap[race.fastestLapDriverId].fastestLaps += 1;
            Object.values(statsMap).forEach((st) => st.historyPoints.push(st.points));
        });

        return Object.values(statsMap).sort((a, b) =>
            (b.points - a.points) || (b.wins - a.wins) || (b.podiums - a.podiums) || (b.fastestLaps - a.fastestLaps)
        );
    }

    return { computeRacePoints, calculateStandings };
});
