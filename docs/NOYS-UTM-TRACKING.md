# NOYS UTM tracking

Use these stable source labels when sharing links to NOYS. The page-view collector stores only the UTM labels and pathname; it does not store the full query string.

| Channel | utm_source | utm_medium | utm_campaign |
|---|---|---|---|
| Telegram channel | telegram | social | noys_content |
| Telegram group | telegram | community | noys_content |
| Substack NOYS | substack | newsletter | noys_content |
| Threads | threads | social | noys_content |
| Instagram | instagram | social | noys_content |
| YouTube | youtube | video | noys_content |

## URL pattern

Append these parameters to the destination page:

`?utm_source=telegram&utm_medium=social&utm_campaign=noys_content`

For another destination, keep the same labels and replace only the page path. Use lowercase Latin labels; do not put a person's name, email, private identifier, or any sensitive information in UTM values.

## Notes

- A campaign should use one consistent label across posts that belong to the same distribution campaign.
- If comparing a specific episode or article, use a separate campaign label such as `episode_04_launch` or `article_kafala_launch`.
- Do not add the full search query or private user data to UTM parameters.
- UTM reporting is based on visits that retain these parameters when the page first loads. Internal PJAX navigation does not create a new campaign visit.
