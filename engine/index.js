// @saxster/atlas: everything a figure needs, from one import. Each module is also importable on its own
// ('@saxster/atlas/stage.js', '@saxster/atlas/prims.js' …), which is what the examples do.
export {
  createStage, draggable, rayAxisClosest, wireModeBar, mountMediumBar, mountQuirkBar, mountSwatchBar, mountCutBar, mountShareButton, stepDraggableLoad, ensureInkChromeDefs,
  MEDIUMS, QUIRKS, DEFAULT_QUIRK, QUIRK_PRESETS, resolveQuirk,
  TAU, clamp01, clamp, lerp, fract, mod, smooth, smoothstep, ease,
  phase, win, warpTime, spring as motionSpring, settleShake, squashStretch, eases,
  hash, rand, rrange, loopNoise,
  cubicBezier, bez, rubberband, projectMomentum, stagger, dwell, pingPong, anticipate, followThrough, pulseBeat, posterizeTime,
  camDolly, camZoom, camOrbit, camCrane, camDollyZoom, camHandheld,
  settledFlowPhase, createMotionGovernor, sharedAnchorDelta,
  sCurveIndex, snapLogStop, eventKeyframes, bindPlaybackLifecycle,
  MOTION_FEELS, MOTION_PRESETS, SPRING_PRESETS, springFromDurationBounce, normalizeMotionFeel, applyMotionFeel,
  stepSpring, areaSquash, leadFollowAxes, sizeWeightedPull,
  timeline, createFixedStepper, stepFixed, defineParamSchema, validateParams, fuzzParamSamples,
  autoFrameCamera, createSignalBus,
} from './stage.js';
export { frameAssemblies, separateLabels } from './framing.js';
export { auditDeliverable } from './mesh-audit.js';
export { mountFigure } from './mount.js';
export { renderComicStripHTML, renderComicPanelSVG, renderByrneInlineHTML, mountComicStrip } from './comic.js';
export { startBook } from './book.js';
export { startMachine, speedLabel } from './machine.js';
export { startExplorer } from './explorer.js';
export { startSandbox } from './sandbox.js';
export { startWorkbench, computeWorkbenchTour, normalizeCurriculum, computeWorkbenchProgress, buildStepOutcome } from './workbench.js';
export { startStory } from './story-runner.js';
export { part, box, cyl, xAxis, zAxis, lines, studioGrid, arrow, setArrow, rod, liveTube, gearGeo, gear, rackGeo, rack, spring, shadeMat, PALETTE, TONE, ATLAS_INKS, V, applyTheme, themeGrey, themeScene, setLiveAccent, applyClipPlanes } from './parts.js';
export { createEngine, createAssemblyController, normalPassTone, createRenderDiff, computeBlitViewport, createSharedBlitPool } from './render.js';
export { axes, plot, area, surface, curve, vector, field, streamline, fieldLines, flowBeads, lattice, blob, particles, molecule, parseXYZ, linkage, canvasPlate, billboard, graph3D } from './prims.js';
export { chart, samples, scale, moveCursor, moveTangent, setLivePath, interpViewBox, focusViewBox, samplePolyline, beadSlots, pathBeads, sequenceLanes, textAdvanceEm, waterfallWalk, waterfallChart, sankeyLayout, sankeyChart, computeBarDelta, isoStackChart, updateIsoStackChart, spanTimelineLayout, spanTimeline, bindSpanTimeline, setSpanTimelineCursor, slopeLayout, slopeChart, waffleLayout, waffleChart, brushChart, setBrushRange, bindBrushChart, graphChart } from './chart.js';
export { renderControl, updateControl, bindControls, mountControlModeBar, createAutoplayDirector, ensureDiegeticStyles, STATUS_ORB_VARIANTS, statusOrb, compareCurtain, bindCompareCurtain, previewStage, bindPreviewStage, mountFloatingDock, createUndoStack, showActionReceipt, clampSpaceDeckZoom, stepSpaceDeck, mountSpaceDeck, holdToConfirm, bindHoldToConfirm, rollDigits, updateRollDigits, previewRail, bindPreviewRail, createRefractionMap, refractionFilterSvg, mountOpticalLoupe, slideToConfirm, bindSlideToConfirm, bindPullPhysics } from './diegetic.js';
export { checks, near, deriv, integ, bisect, rk4, mean, variance, meanWithin, chiSquare, chiSquareCDF, chiSquareCritical, normalQuantile, binomial, checkLinkLengths, checkTrajectory } from './checks.js';
export { circleIntersect, sliderCrank, fourBar, gearRatio, rackPinion, differential, createSolver, twoLinkIK, fabrik, jacobianIK } from './kinematics.js';
export { solveLinear, solveNetwork, quantileSeeds, opticSag, traceAxisymmetricRays, perceptualGlow, computeRefractionField, createWorld2D, addBody2D, addConstraint2D, stepWorld2D, worldMomentum2D, worldEnergy2D, simulateWorld2D, windFrame, windSample, windVelocity, windDeform, windRestPoint, windDeformNormal, cie1931XYZ, xyzToLinearSRGB, wavelengthToLinearSRGB, fresnelDielectric, thinFilmReflectance, soapBubbleSeptum, diffractionGrating, diffractionSpectrum, photoelasticStressColor, birefringenceSplit, traceGrinRay, fresnelLensProfile, beerLambert, rayleighPhase, henyeyGreensteinPhase } from './solvers.js';
export { SFX_WAVEFORMS, SFX_PRESETS, normalizeSfxRecipe, synthSfxSamples, encodeWav, resolveVoiceSfx } from './sfx.js';
export { playTone, playBoop, playClick, playKnock, createHum, mountSoundToggle, playRecipe, computeSpatialMix, playSpatial, createSoundEngine } from './sound.js';
export { normalizeLayout, parseLdtk, resolveAutoTiles, layoutToPlanSpec, layoutToIsoSpec, layoutToNetwork } from './layout.js';
export { parseBbmodel, sampleBbmodelPose } from './bbmodel.js';
export { parseInk, parseTag, collectStageOp, createStory, auditStoryGraph, storyToGraph } from './story.js';
export { normalizeGraph, toposort, findCycles, connectedComponents, shortestPath, criticalPath, neighborhood, graphMetrics, resolveOverlap, clipSegmentToBox, layoutLayered, layoutForce, layoutForceAt, graphToIsoSpec } from './graph.js';
export { createRoomState, diffRoomPatch, applyRoomPatch, tallyPredictions, createLocalRoom } from './room.js';
export { resolveControlLockMap, applyControlLocksToDOM, applyMysteryBoxMask, applyRegimeShiftBanner } from './guided-controls.js';
export { parseExactRational, rationalsEqual, isLowestTerms, evaluateFigureGoal, createFigureTaskController } from './figure-task.js';
export { stepSpineModel, renderSpineMachineSVG, createSpineMachine } from './spine-machine.js';
export { SPINE_PRESETS, getSpinePreset, verifySpinePresets } from './spine-presets.js';
export { tokenizeQuery, buildIdf, scoreItem, rankSearch } from './search.js';
export { scrub, val, term, byrne, aside, paramChip, codeBlock, badge, foilCard, diffList, diffStepState, beatBadge, calloutBox, learnChecklist, stateTable, frameInspector, bindProse, anatomyOverlay, bindAnatomyOverlay } from './prose.js';
export { breadboard, mcuBoard, jumperWire, ledComponent, resistorComponent, servoComponent, ultrasonicComponent, braidedRope } from './phys_kit.js';
export * from './cad_kit.js';
export * from './iso_kit.js';
export * from './draft_kit.js';
export { rng } from './rng.js';
export { readTheme, resolveCssColor, observeThemeChanges, KYM, BYRNE_THEME, parseColor, compositeOver, srgbLuminance, wcagContrast, auditTheme, ACCENT_SWATCHES, TONAL_STOPS, tonalScale, TYPOGRAPHY_PRESETS, RADIUS_PRESETS, controlRadius, deriveNeutralTokens, deriveAccentTokens, applyAccentTokens, applyVoice, transitionVoice, mountVoiceBar, buildThemeCssSnippet, mountThemeStudio } from './theme.js';
export { DEFAULT_VOICE, VOICE_IDS, VOICE_ALIASES, VOICES, resolveVoice, listVoices } from './voices.js';
export { PIN_SOURCES, PIN_SEVERITIES, createReviewPin, encodeReviewPins, decodeReviewPins, formatInspectPacket, formatCameraPatch, mountStageOverlay } from './review.js';
export { computeOpticalBox, analyzeGridContainer, DEFAULT_GRIDLINE_CONTAINERS, measureGridlines, clearGridlines } from './gridlines-probe.js';
export { buildSlideMeta, mountPresentMode } from './present.js';
export { buildTakesSpec, mountTakesBoard } from './takes.js';
export { OUTCOME_STATES, DEFAULT_PASSIVE_EVENTS, stampEvidence, computeOutcome, validateManipulativeSymbolBridge, defineLessonMoments } from './moments.js';
export { BOARD_SPEEDS, BOARD_SUBJECT_PRESETS, renderByrneMathHTML, stripByrneMarkup, formatBoardTime, buildBoardTimeline, boardPoseAt, stepStartTime, stepSettledTime, renderBoardTextSolutionHTML, mountBoard } from './board.js';
export { B_COL, roleColor, fmtNum, esc, HALO, svgWrap, drawNumberLine, drawFactorTree, drawVenn, drawBarModel, drawAreaBox, drawBalanceScale, drawStaircase, drawCoordGraph, drawAngleDiagram, drawShapeGeometry, drawProbTree, drawVectorMatrix, drawTruthTable, drawRightTriangleTrig, drawPegboardBell, drawCompassLocus, drawTransformGrid, drawBoxStemPlot, BOARD_DIAGRAM_PRIMITIVES } from './board_diagrams.js';
export { AtlasBoardElement, defineAtlasBoardElement } from './board_element.js';
