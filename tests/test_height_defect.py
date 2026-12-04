"""I-18 regression: a part of the wrong height must not Pass because the fit left the board.

Each case builds a part from a reference CAD with only its height changed, stands it on a flat
board, labels the lowest 2.5 mm Unobserved (fusion's board cut leaves that band out of real
meshes), adds 0.15 mm noise, and runs the service's own sequence: global_register ->
check_ambiguity -> compute_deviation -> compute_verdict, at a 4 mm tolerance.

Before I-18, the parts 6 mm too tall returned Pass: `refine` lifted the CAD 6 mm off the board
until the top faces met. On Linux a part 9 mm too short Passed the same way, with the CAD sunk
9 mm below the board. Each case is fitted once and judged twice, without and with the board
surface, so the "before" verdict is asserted too and a change in the underlying fit shows up
here, not as a silent change of meaning.

It is synthetic: scaled CADs, no capture and no reconstruction. It tests the verdict logic only.

The suite runs seed 0 of the main table and all three seeds of the too-short case (about a
minute). Set PROOFSHAPE_ALL_SEEDS=1 to run the review's three seeds throughout. All three were
run for I-18's record.
"""

from __future__ import annotations

import os
from pathlib import Path

import numpy as np
import pytest
from inspection import registration
from inspection.cad import load_mesh
from inspection.deviation import compute_deviation
from inspection.pose_judgement import OFF_BOARD_HEIGHT_LIMIT_MM
from inspection.synthetic import densify_mesh
from inspection.verdict import compute_verdict

from recon.part_segmentation import BoardSurface
from recon.provenance import LABEL_OBSERVED, LABEL_UNOBSERVED

REFERENCE_CAD = Path(__file__).resolve().parents[1] / "fixtures" / "reference_cad"
TRIANGLE = "g02_03_right_triangle_40x30x20mm.stl"
PRISM = "s04_triangular_prism_60-26-65x30mm.stl"
PLATE = "g05_00_control_50x32x20mm.stl"

TOLERANCE_MM = 4.0
UNOBSERVED_BELOW_MM = 2.5
NOISE_SIGMA_MM = 0.15
SEEDS = (0, 1, 2) if os.environ.get("PROOFSHAPE_ALL_SEEDS") else (0,)

BOARD = BoardSurface(
    slope_x=0.0,
    slope_y=0.0,
    z_at_origin_mm=0.0,
    offset_mm=0.0,
    tilt_deg=0.0,
    residual_sigma_mm=0.2,
    inlier_count=5000,
    candidate_count=5000,
    board_layer_top_mm=2.0,
    height_threshold_mm=2.0,
)
SPEC = {
    "features": [
        {
            "name": "overall",
            "kind": "overall",
            "tolerance_mm": TOLERANCE_MM,
            "critical": True,
        }
    ]
}


def _wrong_height_model(cad, z_scale: float, seed: int):
    cad_vertices, cad_faces, _units = cad
    rng = np.random.default_rng(seed)
    part = cad_vertices.copy()
    part[:, 2] = (part[:, 2] - part[:, 2].min()) * z_scale  # the defect: height only
    part, faces = densify_mesh(part, cad_faces, 2.0)
    # CAD is z-up from z = 0; the board frame's height is -z. Then a yaw and a shift.
    yaw = np.radians(37.0)
    rotation = np.array(
        [
            [np.cos(yaw), -np.sin(yaw), 0.0],
            [np.sin(yaw), np.cos(yaw), 0.0],
            [0.0, 0.0, 1.0],
        ]
    )
    flip = np.diag([1.0, -1.0, -1.0])
    vertices = (part @ flip.T) @ rotation.T + np.array([80.0, 60.0, 0.0])
    vertices = vertices + rng.normal(0.0, NOISE_SIGMA_MM, vertices.shape)
    labels = np.where(
        -vertices[:, 2] >= UNOBSERVED_BELOW_MM, LABEL_OBSERVED, LABEL_UNOBSERVED
    ).astype(object)
    return (vertices.astype(np.float32), faces, labels)


def _verdict(cad, model, candidates, *, board_surface):
    ambiguity = registration.check_ambiguity(
        candidates, model, cad, board_surface=board_surface
    )
    deviation, measured = compute_deviation(
        model, cad, ambiguity.best.transformation, BOARD
    )
    vertices, _faces, labels = model
    verdict = compute_verdict(
        deviation,
        measured,
        labels,
        np.full(len(vertices), 0.3),
        vertices,
        (0.0, 0.0, 0.0),
        SPEC,
        orientation_ambiguous=ambiguity.orientation_ambiguous,
        ambiguity_reason_codes=ambiguity.reason_codes,
    )
    return verdict, ambiguity, deviation


def _assert_same_pose_and_readings(
    new_ambiguity, old_ambiguity, new_deviation, old_deviation
):
    """The guard only judges the pose: the pose and every reading are what they were.

    Compared to 1e-6 mm, not bit for bit: Open3D's ICP sums in parallel, so two runs of the same
    fit differ around 1e-14 unless OMP_NUM_THREADS=1.
    """
    np.testing.assert_allclose(
        new_ambiguity.best.transformation,
        old_ambiguity.best.transformation,
        rtol=0,
        atol=1e-6,
    )
    np.testing.assert_allclose(
        new_deviation, old_deviation, rtol=0, atol=1e-6, equal_nan=True
    )


# (CAD, height scale, seed) -> the verdict before I-18 and with it.
# s-04 at x0.7 (9 mm short) is not here: its outcome depends on the platform, see the last test.
CASES = [
    # Right height: Pass, and I-18 must not touch it.
    *[
        (cad, 1.0, seed, "Pass", "Pass")
        for cad in (TRIANGLE, PRISM, PLATE)
        for seed in SEEDS
    ],
    # 6 mm too short: the fit stays on the board, the top face reads low, Fail. Unchanged.
    *[(cad, 0.7, seed, "Fail", "Fail") for cad in (TRIANGLE, PLATE) for seed in SEEDS],
    # 6 mm too tall: the fit floats 6 mm off the board and the part Passed. Now Rescan.
    *[
        (cad, 1.3, seed, "Pass", "Rescan")
        for cad in (TRIANGLE, PLATE)
        for seed in SEEDS
    ],
    # s-04, 9 mm too tall: already Rescan (`overall_in_plane_high_sigma`), with the CAD 7 to
    # 9 mm off the board. It stays Rescan, and the reason is now the pose.
    *[(PRISM, 1.3, seed, "Rescan", "Rescan") for seed in SEEDS],
]


@pytest.mark.parametrize(("cad_name", "z_scale", "seed", "before", "after"), CASES)
def test_wrong_height_parts_never_pass_and_right_height_parts_still_do(
    cad_name, z_scale, seed, before, after
):
    cad = load_mesh(REFERENCE_CAD / cad_name)
    model = _wrong_height_model(cad, z_scale, seed)
    candidates = registration.global_register(model, cad)

    old_verdict, old_ambiguity, old_deviation = _verdict(
        cad, model, candidates, board_surface=None
    )
    new_verdict, new_ambiguity, new_deviation = _verdict(
        cad, model, candidates, board_surface=BOARD
    )

    assert old_verdict["verdict"] == before
    assert new_verdict["verdict"] == after
    _assert_same_pose_and_readings(
        new_ambiguity, old_ambiguity, new_deviation, old_deviation
    )
    assert old_ambiguity.board_contact is None

    contact = new_ambiguity.board_contact
    too_tall = z_scale > 1.0
    assert contact.off_board is too_tall
    assert (registration.REASON_OFF_BOARD in new_verdict["reason_codes"]) is too_tall
    if too_tall:
        assert contact.base_height_mm > OFF_BOARD_HEIGHT_LIMIT_MM
        # Only this guard fired, so the report doesn't also claim two plausible orientations.
        assert (
            registration.REASON_ORIENTATION_AMBIGUOUS not in new_verdict["reason_codes"]
        )
        assert new_verdict["orientation_ambiguous"] is True
    else:
        assert abs(contact.base_height_mm) < 0.5
        assert new_verdict["reason_codes"] == old_verdict["reason_codes"]
        assert (
            new_verdict["orientation_ambiguous"] == old_verdict["orientation_ambiguous"]
        )


@pytest.mark.parametrize("seed", (0, 1, 2))
def test_a_part_far_too_short_never_passes(seed):
    # s-04 at 21 mm instead of 30. What registration does with it depends on the platform
    # (recorded in I-18's notes, 2026-12-02; the cause isn't established):
    #   * macOS: no candidate has an Observed correspondence within reach, so check_ambiguity
    #     raises with or without the board surface. The service records that as
    #     `registration_failed`, which is Rescan.
    #   * Linux (CI): a candidate refines. On seeds 0 and 1 the fit sinks the CAD 9.0 mm below
    #     the board and the part Passed before I-18; on seed 2 it stays on the board and Fails.
    # All three seeds run, because this is the only case that hides a part below the plane.
    cad = load_mesh(REFERENCE_CAD / PRISM)
    model = _wrong_height_model(cad, 0.7, seed)
    candidates = registration.global_register(model, cad)
    try:
        old_verdict, old_ambiguity, old_deviation = _verdict(
            cad, model, candidates, board_surface=None
        )
    except ValueError as exc:
        assert "No candidate could be refined" in str(exc)
        with pytest.raises(ValueError, match="No candidate could be refined"):
            registration.check_ambiguity(candidates, model, cad, board_surface=BOARD)
        return

    new_verdict, new_ambiguity, new_deviation = _verdict(
        cad, model, candidates, board_surface=BOARD
    )
    _assert_same_pose_and_readings(
        new_ambiguity, old_ambiguity, new_deviation, old_deviation
    )
    contact = new_ambiguity.board_contact
    detail = f"base {contact.base_height_mm:+.2f} mm, tilt {contact.tilt_deg:.2f} deg"

    assert new_verdict["verdict"] != "Pass", f"a part 9 mm too short Passed: {detail}"
    if contact.off_board:
        assert contact.base_height_mm < -OFF_BOARD_HEIGHT_LIMIT_MM, detail
        assert new_verdict["verdict"] == "Rescan"
        assert registration.REASON_OFF_BOARD in new_verdict["reason_codes"]
    else:
        # The fit stayed on the board, so the height error shows and the guard adds nothing.
        assert new_verdict["verdict"] == old_verdict["verdict"], detail
        assert new_verdict["reason_codes"] == old_verdict["reason_codes"]
