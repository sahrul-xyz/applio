import { Application, Note } from "../models/index.js";
import { sendSuccess, sendError } from "../utils/api-response.js";

function notFound(res, message = "Note not found") {
  return sendError(res, { status: 404, code: "NOT_FOUND", message });
}

async function findOwnedNote(req) {
  return Note.findOne({
    where: { id: req.params.id },
    include: [
      {
        model: Application,
        attributes: [],
        where: { user_id: req.user.id },
        required: true,
      },
    ],
  });
}

export async function listNotes(req, res, next) {
  try {
    const application = await Application.findOne({
      where: { id: req.params.id, user_id: req.user.id },
    });
    if (!application) return notFound(res, "Application not found");

    const { page, limit } = req.validatedQuery;
    const { rows, count } = await Note.findAndCountAll({
      where: { application_id: application.id },
      order: [
        ["created_at", "DESC"],
        ["id", "DESC"],
      ],
      limit,
      offset: (page - 1) * limit,
    });

    return sendSuccess(res, {
      status: 200,
      message: "Request successful",
      data: rows,
      meta: {
        currentPage: page,
        limit,
        totalItems: count,
        totalPages: Math.ceil(count / limit),
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function createNote(req, res, next) {
  try {
    const application = await Application.findOne({
      where: { id: req.params.id, user_id: req.user.id },
    });
    if (!application) return notFound(res, "Application not found");

    const note = await Note.create({
      application_id: application.id,
      content: req.body.content,
    });

    return sendSuccess(res, {
      status: 201,
      message: "Note created successfully",
      data: note,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getNote(req, res, next) {
  try {
    const note = await findOwnedNote(req);
    if (!note) return notFound(res);

    return sendSuccess(res, { status: 200, message: "Request successful", data: note });
  } catch (error) {
    return next(error);
  }
}

export async function updateNote(req, res, next) {
  try {
    const note = await findOwnedNote(req);
    if (!note) return notFound(res);

    await note.update({ content: req.body.content });
    return sendSuccess(res, {
      status: 200,
      message: "Note updated successfully",
      data: note,
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteNote(req, res, next) {
  try {
    const note = await findOwnedNote(req);
    if (!note) return notFound(res);

    await note.destroy();
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
}
