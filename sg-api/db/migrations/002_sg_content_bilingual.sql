-- Upgrade legacy single-language sg_content JSON to bilingual fields (additive).

UPDATE sg_content
SET
  draft_payload = (
    (draft_payload
      || jsonb_build_object(
           'venueNameEn', to_jsonb(
             COALESCE(NULLIF(draft_payload->>'venueNameEn', ''), NULLIF(draft_payload->>'venueName', ''), 'Lisboeta Pickleball playground')
           ),
           'venueNameZh', to_jsonb(
             COALESCE(NULLIF(draft_payload->>'venueNameZh', ''), 'Lisboeta Pickleball playground')
           ),
           'locationTextEn', to_jsonb(
             COALESCE(NULLIF(draft_payload->>'locationTextEn', ''), NULLIF(draft_payload->>'locationText', ''), 'Nostalgic Macau, R89 & R100')
           ),
           'locationTextZh', to_jsonb(
             COALESCE(NULLIF(draft_payload->>'locationTextZh', ''), '懷舊澳門區，R89 & R100')
           ),
           'descriptionTextEn', to_jsonb(
             COALESCE(
               NULLIF(draft_payload->>'descriptionTextEn', ''),
               NULLIF(draft_payload->>'descriptionText', ''),
               'Book a social pickleball session with friends. Pay by bank transfer after you confirm your seats — we will match payment to your phone number.'
             )
           ),
           'descriptionTextZh', to_jsonb(COALESCE(NULLIF(draft_payload->>'descriptionTextZh', ''), ''))
         ))
    - 'venueName'
    - 'locationText'
    - 'descriptionText'
  ),
  published_payload = (
    (published_payload
      || jsonb_build_object(
           'venueNameEn', to_jsonb(
             COALESCE(NULLIF(published_payload->>'venueNameEn', ''), NULLIF(published_payload->>'venueName', ''), 'Lisboeta Pickleball playground')
           ),
           'venueNameZh', to_jsonb(
             COALESCE(NULLIF(published_payload->>'venueNameZh', ''), 'Lisboeta Pickleball playground')
           ),
           'locationTextEn', to_jsonb(
             COALESCE(NULLIF(published_payload->>'locationTextEn', ''), NULLIF(published_payload->>'locationText', ''), 'Nostalgic Macau, R89 & R100')
           ),
           'locationTextZh', to_jsonb(
             COALESCE(NULLIF(published_payload->>'locationTextZh', ''), '懷舊澳門區，R89 & R100')
           ),
           'descriptionTextEn', to_jsonb(
             COALESCE(
               NULLIF(published_payload->>'descriptionTextEn', ''),
               NULLIF(published_payload->>'descriptionText', ''),
               'Book a social pickleball session with friends. Pay by bank transfer after you confirm your seats — we will match payment to your phone number.'
             )
           ),
           'descriptionTextZh', to_jsonb(COALESCE(NULLIF(published_payload->>'descriptionTextZh', ''), ''))
         ))
    - 'venueName'
    - 'locationText'
    - 'descriptionText'
  )
WHERE id = 1
  AND (
    NOT (draft_payload ? 'venueNameEn')
    OR NOT (published_payload ? 'venueNameEn')
    OR (draft_payload ?| ARRAY['venueName', 'locationText', 'descriptionText'])
    OR (published_payload ?| ARRAY['venueName', 'locationText', 'descriptionText'])
  );