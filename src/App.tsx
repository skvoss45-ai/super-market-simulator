import React, { useEffect, useRef, useState } from 'react';
import { GameHUD, type ActiveModal } from './components/GameHUD';
import { LoadingScreen } from './components/LoadingScreen';
import { GameModals } from './components/Modals';
import { GameEngine } from './game/engine';
import type { GameSnapshot } from './game/types';

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [snap, setSnap] = useState<GameSnapshot | null>(null);
  const [modal, setModal] = useState<ActiveModal>(null);
  const [hasSave, setHasSave] = useState(false);

  // Real staged async loading state
  const [loadPct, setLoadPct] = useState(0);
  const [stageBn, setStageBn] = useState('শুরু হচ্ছে...');
  const [stageEn, setStageEn] = useState('Preparing Jungle World...');
  const [loadReady, setLoadReady] = useState(false);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    try {
      setHasSave(!!localStorage.getItem('japanese_island_survival_v2'));
    } catch {
      setHasSave(false);
    }

    if (!mountRef.current) return;
    let cancelled = false;
    const engine = new GameEngine(mountRef.current, (next) => {
      if (!cancelled) setSnap(next);
    }, true);
    engineRef.current = engine;

    // Wait briefly so the animated 3D Loading Scene paints first frame cleanly
    const startTimer = window.setTimeout(() => {
      if (cancelled) return;
      void engine
        .initAsync((pct, bn, en) => {
          if (cancelled) return;
          setLoadPct(pct);
          setStageBn(bn);
          setStageEn(en);
        })
        .then(() => {
          if (!cancelled) setLoadReady(true);
        })
        .catch(() => {
          if (!cancelled) {
            setStageEn('Load error — please refresh page');
            setStageBn('লোড করতে সমস্যা হয়েছে — পেজ রিলোড করো');
          }
        });
    }, 140);

    return () => {
      cancelled = true;
      window.clearTimeout(startTimer);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const openModal = (m: ActiveModal) => {
    setModal((cur) => (cur === m ? null : m));
    if (m === null) engineRef.current?.setPaused(false);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0b1220]">
      {/* Isolated WebGL canvas container — never re-mounted by HUD updates */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full z-0" />

      {/* Animated 3D Loading Screen — blocks entry until real loading reaches 100% */}
      {!entered && (
        <LoadingScreen
          progress={loadPct}
          stageBn={stageBn}
          stageEn={stageEn}
          ready={loadReady}
          hasSave={hasSave}
          onEnterWorld={() => {
            setEntered(true);
            engineRef.current?.startGame();
          }}
        />
      )}

      {/* Active Game HUD */}
      {entered && snap && snap.started && (
        <>
          <GameHUD
            snap={snap}
            onJoystick={(x, y) => engineRef.current?.setJoystick(x, y)}
            onAttack={() => engineRef.current?.attack()}
            onInteract={() => engineRef.current?.interact()}
            onJump={() => engineRef.current?.jump()}
            onSprint={(v) => engineRef.current?.setSprintHeld(v)}
            onShield={(v) => engineRef.current?.setShieldHeld(v)}
            onSelectSlot={(idx) => engineRef.current?.selectSlot(idx)}
            onToggleBuild={() => {
              setModal(null);
              engineRef.current?.toggleBuildMode();
            }}
            onOpenModal={openModal}
            onRotateBuild={() => engineRef.current?.rotateBuild()}
            onDemolishBuild={() => engineRef.current?.toggleDemolish()}
            onPlaceBuild={() => engineRef.current?.placeCurrentBuild()}
          />

          <GameModals
            snap={snap}
            modal={modal}
            onClose={() => setModal(null)}
            onUseItem={(loc, idx) => engineRef.current?.useOrEatItem(loc, idx)}
            onRepairItem={(loc, idx) => engineRef.current?.repairItem(loc, idx)}
            onToChest={(idx) => engineRef.current?.transferToChest(idx)}
            onFromChest={(idx) => engineRef.current?.transferFromChest(idx)}
            onCraft={(id) => engineRef.current?.craftRecipe(id)}
            onSelectBuild={(t, tier) => engineRef.current?.setBuildPiece(t, tier)}
            onBuildTier={(tier) => engineRef.current?.setBuildTier(tier)}
            onSetWaypoint={(x, z) => engineRef.current?.setWaypoint(x, z)}
            onClearWaypoint={() => engineRef.current?.clearWaypoint()}
            onCommand={(txt) => engineRef.current?.applyWorldCommand(txt) || ''}
            onGraphics={(g) => engineRef.current?.setGraphics(g)}
            onSound={(v) => engineRef.current?.setSoundEnabled(v)}
            onMusic={(v) => engineRef.current?.setMusicEnabled(v)}
            onLanguage={(l) => engineRef.current?.setLanguage(l)}
            onSave={() => engineRef.current?.saveGame()}
            onReset={() => engineRef.current?.resetGame()}
            onCloseNpc={() => engineRef.current?.closeNpcDialog()}
            onStart={() => engineRef.current?.startGame()}
            onContinueAfterVictory={() => engineRef.current?.continueAfterVictory()}
            onExportGlb={() => engineRef.current?.exportPlayerGlb()}
            onImportGlb={(f) => engineRef.current?.importPlayerGlb(f)}
            onImportPropGlb={(f) => engineRef.current?.importWorldPropGlb(f)}
            onSkipMission={() => engineRef.current?.skipAiMission()}
            onCameraInvertY={(v) => engineRef.current?.setCameraInvertY(v)}
          />
        </>
      )}
    </div>
  );
}
