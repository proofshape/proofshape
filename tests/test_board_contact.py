"""I-18: a CAD pose that leaves the fitted board plane is flagged.

`check_board_contact` is pure geometry, so these tests build the pose and the plane by hand:
a CAD box, a CAD-to-model pose (the board flip, a yaw, a shift), and a board plane with or
without slopes. The board frame's z points into the table, so "above the board" is -z.
"""

from __future__ import annotations

import math
from dataclasses import replace

import numpy as np
import pytest
from inspection.intake_check import (
    UNVERIFIABLE_THRESHOLD_ANY_AXIS_MM,
    UNVERIFIABLE_THRESHOLD_IN_PLANE_MM,
)
from inspection.pose_judgement import (
    OFF_BOARD_HEIGHT_LIMIT_MM,
    OFF_BOARD_TILT_LIMIT_DEG,
    BoardContactResult,
    check_board_contact,
)
from inspection.registration import (
    CAD_TO_BOARD_FLIP,
    REASON_OFF_BOARD,
    REASON_ORIENTATION_AMBIGUOUS,
    AmbiguityCheck,
    CandidatePose,
)

from recon.part_segmentation import BoardSurface


def _board(slope_x: float = 0.0, slope_y: float = 0.0, z0: float = 0.0) -> BoardSurface:
    return BoardSurface(
        slope_x=slope_x,
        slope_y=slope_y,
        z_at_origin_mm=z0,
        offset_mm=0.0,
        tilt_deg=0.0,
        residual_sigma_mm=0.2,
        inlier_count=100,
        candidate_count=100,
        board_layer_top_mm=2.0,
        height_threshold_mm=2.0,
    )


def _box(
    width: float = 40.0, depth: float = 30.0, height: float = 20.0, z0: float = 0.0
):
    return np.array(
        [
            [x, y, z]
            for x in (0.0, width)
            for y in (0.0, depth)
            for z in (z0, z0 + height)
        ]
    )


def _rotation_about_x(deg: float) -> np.ndarray:
    c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg))
    pose = np.eye(4)
    pose[1:3, 1:3] = [[c, -s], [s, c]]
    return pose


def _resting_pose(lift_mm: float = 0.0, yaw_deg: float = 37.0) -> np.ndarray:
    """CAD (z-up from z = 0) -> board frame, resting on z = 0, then lifted by `lift_mm`."""
    c, s = math.cos(math.radians(yaw_deg)), math.sin(math.radians(yaw_deg))
    yaw = np.eye(4)
    yaw[:2, :2] = [[c, -s], [s, c]]
    shift = np.eye(4)
    shift[:3, 3] = [80.0, 60.0, -lift_mm]  # up is -z in the board frame
    return shift @ yaw @ CAD_TO_BOARD_FLIP


def test_base_on_the_plane_is_not_flagged():
    result = check_board_contact(_box(), _resting_pose(), _board())

    assert result.off_board is False
    assert result.base_height_mm == pytest.approx(0.0, abs=1e-9)
    assert result.tilt_deg == pytest.approx(0.0, abs=1e-6)
    assert result.reason == "base on the board plane"


@pytest.mark.parametrize(
    ("lift_mm", "off_board"),
    [
        (OFF_BOARD_HEIGHT_LIMIT_MM - 0.05, False),
        (OFF_BOARD_HEIGHT_LIMIT_MM + 0.05, True),
        (-(OFF_BOARD_HEIGHT_LIMIT_MM - 0.05), False),
        (-(OFF_BOARD_HEIGHT_LIMIT_MM + 0.05), True),
    ],
)
def test_height_limits_on_each_side_of_the_plane(lift_mm, off_board):
    result = check_board_contact(_box(), _resting_pose(lift_mm), _board())

    assert result.base_height_mm == pytest.approx(lift_mm, abs=1e-9)
    assert result.off_board is off_board
    if off_board:
        assert ("above" if lift_mm > 0 else "below") in result.reason


def test_the_height_limit_is_under_the_smallest_tolerance_that_can_pass():
    # Intake refuses a critical tolerance under these thresholds (I-09, I-10), so no smaller
    # tolerance can Pass. With the limit below them, the pose alone can't hide a height error
    # bigger than a tolerance that can Pass. It can still hide up to the limit of a larger
    # error; I-18's notes say so.
    assert OFF_BOARD_HEIGHT_LIMIT_MM < UNVERIFIABLE_THRESHOLD_IN_PLANE_MM
    assert OFF_BOARD_HEIGHT_LIMIT_MM < UNVERIFIABLE_THRESHOLD_ANY_AXIS_MM


@pytest.mark.parametrize(
    ("tilt_deg", "off_board"),
    [
        (OFF_BOARD_TILT_LIMIT_DEG - 0.1, False),
        (OFF_BOARD_TILT_LIMIT_DEG + 0.1, True),
        (-(OFF_BOARD_TILT_LIMIT_DEG + 0.1), True),
    ],
)
def test_tilt_limit(tilt_deg, off_board):
    # Tilt about the x axis through the base's centre line (y = 15), so the base's mean height
    # stays at zero and only the tilt can flag.
    to_centre = np.eye(4)
    to_centre[1, 3] = -15.0
    back = np.eye(4)
    back[1, 3] = 15.0
    pose = _resting_pose(yaw_deg=0.0) @ back @ _rotation_about_x(tilt_deg) @ to_centre

    result = check_board_contact(_box(), pose, _board())

    assert result.tilt_deg == pytest.approx(abs(tilt_deg), abs=1e-6)
    assert result.base_height_mm == pytest.approx(0.0, abs=1e-9)
    assert result.off_board is off_board
    if off_board:
        assert "tilted" in result.reason


def test_an_upside_down_pose_is_flagged_by_its_tilt():
    # The CAD's up axis pointing into the table reads 180 degrees, not 0.
    pose = _resting_pose() @ _rotation_about_x(180.0)

    result = check_board_contact(_box(), pose, _board())

    assert result.tilt_deg == pytest.approx(180.0, abs=1e-6)
    assert result.off_board is True


def test_a_sloped_board_plane_reads_a_part_lying_on_it_as_in_contact():
    slope_x, slope_y, z0 = 0.03, -0.02, 1.5
    board = _board(slope_x, slope_y, z0)
    # Build the frame of the sloped plane: its upward normal and two in-plane axes.
    up = np.array([slope_x, slope_y, -1.0])
    up /= np.linalg.norm(up)
    x_axis = np.cross([0.0, 1.0, 0.0], up)
    x_axis /= np.linalg.norm(x_axis)
    y_axis = np.cross(up, x_axis)
    origin = np.array([50.0, 40.0, slope_x * 50.0 + slope_y * 40.0 + z0])

    def pose_lifted(lift_mm: float) -> np.ndarray:
        pose = np.eye(4)
        pose[:3, :3] = np.column_stack([x_axis, y_axis, up])
        pose[:3, 3] = origin + lift_mm * up
        return pose

    resting = check_board_contact(_box(), pose_lifted(0.0), board)
    assert resting.base_height_mm == pytest.approx(0.0, abs=1e-9)
    assert resting.tilt_deg == pytest.approx(0.0, abs=1e-6)
    assert resting.off_board is False

    # A pose level with z = 0 instead of the sloped plane shows the plane's own tilt.
    level = check_board_contact(_box(), _resting_pose(yaw_deg=0.0), board)
    assert level.tilt_deg == pytest.approx(
        math.degrees(math.atan(math.hypot(slope_x, slope_y))), abs=1e-6
    )

    lifted = check_board_contact(
        _box(), pose_lifted(OFF_BOARD_HEIGHT_LIMIT_MM + 0.5), board
    )
    # Height is measured along z, as BoardSurface does, so it differs from the lift along the
    # normal by the cosine of the plane's tilt.
    assert lifted.base_height_mm == pytest.approx(
        (OFF_BOARD_HEIGHT_LIMIT_MM + 0.5) / abs(up[2]), abs=1e-9
    )
    assert lifted.off_board is True


def test_the_base_is_the_lowest_z_wherever_the_cad_starts():
    # A CAD authored from z = 7 rests on the board when its own lowest face is on the plane.
    pose = _resting_pose()
    pose[2, 3] += 7.0  # CAD z = 7 lands on board z = 0

    result = check_board_contact(_box(z0=7.0), pose, _board())

    assert result.base_height_mm == pytest.approx(0.0, abs=1e-9)
    assert result.off_board is False


@pytest.mark.parametrize("bad", ["vertices", "pose", "plane"])
def test_non_finite_input_is_refused(bad):
    vertices, pose, board = _box(), _resting_pose(), _board()
    if bad == "vertices":
        vertices[0, 0] = np.nan
    elif bad == "pose":
        pose[0, 3] = np.inf
    else:
        board = replace(board, slope_x=float("nan"))

    with pytest.raises(ValueError, match="finite"):
        check_board_contact(vertices, pose, board)


def test_malformed_input_is_refused():
    with pytest.raises(ValueError, match="cad_vertices"):
        check_board_contact(np.zeros((0, 3)), _resting_pose(), _board())
    with pytest.raises(ValueError, match="4x4"):
        check_board_contact(_box(), np.eye(3), _board())
    with pytest.raises(ValueError, match="height_limit_mm"):
        check_board_contact(_box(), _resting_pose(), _board(), height_limit_mm=-1.0)


# --- AmbiguityCheck's reason codes ---------------------------------------------------------------

_POSE = CandidatePose(
    transformation=np.eye(4),
    fitness=1.0,
    inlier_rmse=0.1,
    source="test",
    correspondence_count=10,
)
_ON_BOARD = BoardContactResult(False, 0.1, 0.5, "base on the board plane")
_OFF_BOARD = BoardContactResult(True, 6.0, 0.5, "base +6.00 mm above the board plane")


def _check(
    *, orientation_ambiguous, board_contact=None, pose_ambiguous=None
) -> AmbiguityCheck:
    return AmbiguityCheck(
        orientation_ambiguous=orientation_ambiguous,
        best=_POSE,
        runner_up=None,
        rmse_ratio=None,
        coverage_ratio=None,
        threshold=0.025,
        refined=(_POSE,),
        failed=(),
        board_contact=board_contact,
        pose_ambiguous=pose_ambiguous,
    )


def test_reason_codes_without_a_board_check_are_what_they_were():
    assert _check(orientation_ambiguous=False).reason_codes == ()
    assert _check(orientation_ambiguous=True).reason_codes == (
        REASON_ORIENTATION_AMBIGUOUS,
    )
    assert _check(orientation_ambiguous=False).off_board is False


def test_a_pose_only_off_the_board_gives_only_the_off_board_code():
    check = _check(
        orientation_ambiguous=True, board_contact=_OFF_BOARD, pose_ambiguous=False
    )

    assert check.off_board is True
    assert check.reason_codes == (REASON_OFF_BOARD,)
    assert REASON_OFF_BOARD == "registration_off_board"


def test_an_ambiguous_pose_off_the_board_gives_both_codes():
    check = _check(
        orientation_ambiguous=True, board_contact=_OFF_BOARD, pose_ambiguous=True
    )

    assert check.reason_codes == (REASON_ORIENTATION_AMBIGUOUS, REASON_OFF_BOARD)


def test_an_ambiguous_pose_on_the_board_keeps_the_ambiguity_code_alone():
    check = _check(
        orientation_ambiguous=True, board_contact=_ON_BOARD, pose_ambiguous=True
    )

    assert check.off_board is False
    assert check.reason_codes == (REASON_ORIENTATION_AMBIGUOUS,)
