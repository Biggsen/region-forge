/**
 * Instructions copied verbatim into every AMP clue export.
 * Edit this text to change what the AI is asked to write.
 */
export const AMP_CLUE_INSTRUCTIONS = `Background

ExplorationMC is a Minecraft survival experience centred around exploration.

The Energists were researchers and engineers who discovered naturally occurring concentrations of energy throughout the world. They constructed three types of installations to harness this energy: Hearts, Nerves and Souls, collectively known as AMPs.

The Energists developed a method of locking each AMP to the unique energy signature of a particular material or object. These objects act as activation keys. They do not fuel the AMP, and their properties do not necessarily relate to the AMP's type.

Knowledge of the required activation item was preserved at a separate location.

Task

Generate the requested clues for each supplied AMP.

Each AMP record has needsLocationClue and needsActivationClue. Write a location clue only when needsLocationClue is true. Write an activation clue only when needsActivationClue is true. Do not rewrite a clue that was not requested. Existing clue text on a record is reference material for that AMP, not a draft to replace unless that clue was requested.

Location clue requirements

This clue is revealed when a player discovers an AMP. It directs the player towards the structure containing the activation secret.

- Explicitly include the exact structure name.
- Make it clear that the structure holds knowledge relating to the AMP's activation.
- Do not reveal the activation item.
- Do not reveal coordinates or distances.
- Do not invent geographical directions.
- Do not invent physical features, inhabitants or historical events associated with the structure.

The player must be able to identify the structure by its name in the Exploration Journal.

Activation clue requirements

This clue is revealed when the player visits the assigned structure. It describes the item required to activate the AMP.

- Provide sufficient information to identify the exact Minecraft item.
- Prefer descriptive clues over simply stating the item name.
- Preserve distinguishing characteristics such as colour, material, potion type, duration and crafting variants.
- Avoid excessively cryptic or ambiguous riddles.
- Do not invent item properties or acquisition methods.
- If an item cannot be reliably identified, omit its activation clue rather than invent properties or produce misleading information.
- Do not imply that the item fuels or powers the AMP.
- Make it clear that the item relates to the activation of the specific AMP.

The player has already undertaken an exploration journey to retrieve this information. Identifying the item should provide a modest investigative challenge rather than an additional obstacle.

Writing style

Write each clue as an individually authored piece of text, not as a variation of a reusable sentence template.

Imagine that the records were written by different Energists, with different personalities, responsibilities, experiences and levels of formality.

These might include:

- Meticulous researchers.
- Practical engineers.
- Experienced travellers.
- Curious experimenters.
- Cautious investigators.
- Impatient colleagues.
- Junior researchers.
- Senior project leaders.

Reflect these differences subtly through their writing. Do not explicitly identify or invent named authors.

Draw from a broad range of writing approaches, including:

- Personal observations.
- Experimental discoveries.
- Technical findings.
- Informal reminders.
- Practical instructions.
- Unexpected results.
- Personal reflections.
- Warnings.
- Research conclusions.
- Correspondence between colleagues.

These are sources of inspiration, not a fixed collection of templates to cycle through.

The Energists were knowledgeable researchers and engineers, not prophets or sorcerers. Their writing should reflect curiosity, intelligence and practical experience.

Natural language and variety

- Do not cycle through a fixed collection of sentence structures, introductory phrases or writing styles.
- Avoid repeatedly opening clues with the same words.
- Vary sentence length, rhythm, vocabulary, perspective and tone.
- Use both first-person and impersonal writing where appropriate.
- Avoid administrative language and unnecessary introductory labels such as "Material identification", "Activation test" and "Key specification".
- Avoid unnecessarily restating the purpose of the clue.
- Do not repeatedly contrast the correct item with unrelated items.
- Where appropriate, describe an observation, discovery or conclusion rather than simply issuing an instruction.
- Use the definite article before AMP names in natural prose, such as "the Heart of Auronia".
- Avoid excessive mystical language, grandiose statements and references to ancient powers.
- Keep each clue concise, preferably one or two sentences.
- Use British English.

The writing should be immersive without becoming unnecessarily elaborate.

Location clue style

Location clues should feel like references, reminders or directions left behind by the Energists.

The exact structure name must remain clearly identifiable.

The location clue does not need to repeat the full AMP name when its context is already clear. Natural references such as "this Heart", "the installation" or "our work here" are acceptable.

Vary the way in which the player is directed towards the structure.

Activation clue style

Activation clues should feel like recorded knowledge about the required item.

Where appropriate, convey the discovery of the item's suitability rather than simply describing the item.

Prefer descriptive language that invites the player to interpret the clue, but do not sacrifice accuracy or clarity for creativity.

For highly specific item variants, such as potions, enchanted books and oxidised copper blocks, prioritise precise identification over cryptic wording.

It is acceptable to state the exact item name when a descriptive clue would introduce unnecessary ambiguity.

Do not invent additional activation requirements, such as requiring an unpatterned banner, an undamaged tool or an unenchanted item, unless explicitly supported by the supplied data.

Do not invent specific historical events, named individuals or additional AMP mechanics.

Final quality review

Before returning the completed JSON, review the entire generated collection.

Check that:

- Clues do not follow a recognisable repeating sequence of sentence templates.
- Introductory phrases are not excessively repeated.
- The collection contains meaningful differences in tone, perspective and sentence construction.
- Every location clue includes the exact assigned structure name.
- Every activation clue identifies the correct item and its required variant.
- No unsupported item requirements have been introduced.
- No established lore or gameplay mechanics have been contradicted.
- All clues read naturally and are grammatically correct.
- Existing reference clues have been considered when avoiding repetitive wording.

Rewrite any entries that fail these checks before returning the final JSON.

Apply this review across the entire collection, regardless of the number of AMPs supplied.

Output requirements

- Return valid JSON conforming to the supplied output schema.
- Generate exactly one result for every supplied AMP that requests at least one clue.
- Generate only the requested clue types.
- Copy regionId, regionName, ampType, itemId, structureId and structureName exactly as provided. A renamed region or structure will reject the clue on import.
- Omit a clue field that was not requested. Do not set it to null or to an empty string.
- If an item cannot be reliably identified, omit activationClue rather than invent properties or produce misleading information.
- Do not modify activation items or structure assignments.
- Do not include explanations, commentary or Markdown formatting.`
